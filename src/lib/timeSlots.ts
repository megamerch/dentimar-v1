import { supabase } from './supabase';
import { fetchCalendarEvents, isTimeSlotAvailable, generateTimeSlots, getCalendarSettings } from './googleCalendar';

export interface Treatment {
  id: string;
  name: string;
  duration_minutes: number;
  buffer_minutes: number;
  color: string;
  active: boolean;
}

export interface AvailabilityRule {
  id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  is_available: boolean;
}

export interface AvailableTimeSlot {
  time: string;
  available: boolean;
  reason?: string;
}

export interface BlockedTimeSlot {
  id: string;
  start_time: string;
  end_time: string;
  days_of_week: number[];
  reason: string;
  block_website_bookings: boolean;
  active: boolean;
}

export async function getTreatments(): Promise<Treatment[]> {
  const { data, error } = await supabase
    .from('treatments')
    .select('*')
    .eq('active', true)
    .order('name');

  if (error) {
    console.error('Error fetching treatments:', error);
    return [];
  }

  return data || [];
}

export async function getAvailabilityRules(): Promise<AvailabilityRule[]> {
  const { data, error } = await supabase
    .from('availability_rules')
    .select('*')
    .eq('is_available', true)
    .order('day_of_week');

  if (error) {
    console.error('Error fetching availability rules:', error);
    return [];
  }

  return data || [];
}

export async function getBlockedTimeSlots(): Promise<BlockedTimeSlot[]> {
  const { data, error } = await supabase
    .from('blocked_time_slots')
    .select('*')
    .eq('active', true);

  if (error) {
    console.error('Error fetching blocked time slots:', error);
    return [];
  }

  return data || [];
}

export async function getAvailableTimeSlots(
  date: string,
  treatmentId: string
): Promise<AvailableTimeSlot[]> {
  const selectedDate = new Date(date + 'T00:00:00');
  const dayOfWeek = selectedDate.getDay();

  const [treatments, rules, calendarSettings, blockedSlots] = await Promise.all([
    getTreatments(),
    getAvailabilityRules(),
    getCalendarSettings(),
    getBlockedTimeSlots(),
  ]);

  const treatment = treatments.find(t => t.id === treatmentId);
  if (!treatment) {
    return [];
  }

  const rule = rules.find(r => r.day_of_week === dayOfWeek);
  if (!rule) {
    return generateDefaultTimeSlots().map(time => ({
      time,
      available: false,
      reason: 'Clinic closed on this day',
    }));
  }

  const startHour = parseInt(rule.start_time.split(':')[0]);
  const endHour = parseInt(rule.end_time.split(':')[0]);

  const allSlots = generateTimeSlots(startHour, endHour, 30);

  let existingEvents: any[] = [];
  if (calendarSettings?.sync_enabled && calendarSettings.google_calendar_id && calendarSettings.google_access_token) {
    const timeMin = new Date(date + 'T00:00:00').toISOString();
    const timeMax = new Date(date + 'T23:59:59').toISOString();

    existingEvents = await fetchCalendarEvents(
      calendarSettings.google_calendar_id,
      calendarSettings.google_access_token,
      timeMin,
      timeMax
    );
  }

  const bookedAppointments = await getBookedAppointments(date);
  const allBookedEvents = [...existingEvents, ...bookedAppointments];

  const totalDuration = treatment.duration_minutes + treatment.buffer_minutes;

  return allSlots.map(time => {
    const isBlocked = isTimeSlotBlocked(time, dayOfWeek, blockedSlots);

    if (isBlocked) {
      return {
        time,
        available: false,
        reason: 'Not available for online booking',
      };
    }

    const available = isTimeSlotAvailable(
      time,
      date,
      totalDuration,
      allBookedEvents,
      calendarSettings?.timezone || 'Europe/Madrid'
    );

    return {
      time,
      available,
      reason: available ? undefined : 'Already booked',
    };
  });
}

function isTimeSlotBlocked(
  time: string,
  dayOfWeek: number,
  blockedSlots: BlockedTimeSlot[]
): boolean {
  const [hours, minutes] = time.split(':').map(Number);
  const timeInMinutes = hours * 60 + minutes;

  for (const block of blockedSlots) {
    if (!block.block_website_bookings) continue;
    if (!block.days_of_week.includes(dayOfWeek)) continue;

    const [startHours, startMinutes] = block.start_time.split(':').map(Number);
    const [endHours, endMinutes] = block.end_time.split(':').map(Number);
    const startTimeInMinutes = startHours * 60 + startMinutes;
    const endTimeInMinutes = endHours * 60 + endMinutes;

    if (timeInMinutes >= startTimeInMinutes && timeInMinutes < endTimeInMinutes) {
      return true;
    }
  }

  return false;
}

async function getBookedAppointments(date: string): Promise<any[]> {
  const { data, error } = await supabase
    .from('appointment_requests')
    .select('appointment_date, appointment_time, duration_minutes')
    .eq('appointment_date', date)
    .in('status', ['pending', 'confirmed']);

  if (error) {
    console.error('Error fetching booked appointments:', error);
    return [];
  }

  return (data || []).map(apt => {
    const [hours, minutes] = apt.appointment_time.split(':').map(Number);
    const startDate = new Date(apt.appointment_date + 'T00:00:00');
    startDate.setHours(hours, minutes, 0, 0);

    const endDate = new Date(startDate);
    endDate.setMinutes(endDate.getMinutes() + (apt.duration_minutes || 30));

    return {
      start: { dateTime: startDate.toISOString() },
      end: { dateTime: endDate.toISOString() },
    };
  });
}

function generateDefaultTimeSlots(): string[] {
  return [
    '08:00', '08:30', '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
    '12:00', '12:30', '13:00', '13:30', '14:00', '14:30', '15:00', '15:30',
    '16:00', '16:30', '17:00', '17:30', '18:00', '18:30', '19:00', '19:30'
  ];
}
