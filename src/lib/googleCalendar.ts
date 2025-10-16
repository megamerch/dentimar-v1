import { supabase } from './supabase';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

export interface CalendarSettings {
  id: string;
  google_calendar_id: string;
  google_access_token: string;
  google_refresh_token: string;
  token_expires_at: string;
  last_sync_at: string;
  sync_enabled: boolean;
  timezone: string;
}

export interface CalendarEvent {
  id?: string;
  summary: string;
  description?: string;
  start: {
    dateTime: string;
    timeZone: string;
  };
  end: {
    dateTime: string;
    timeZone: string;
  };
}

export interface TimeSlot {
  time: string;
  available: boolean;
}

export async function getCalendarSettings(): Promise<CalendarSettings | null> {
  const { data, error } = await supabase
    .from('calendar_settings')
    .select('*')
    .maybeSingle();

  if (error) {
    console.error('Error fetching calendar settings:', error);
    return null;
  }

  return data;
}

export async function updateCalendarSettings(settings: Partial<CalendarSettings>): Promise<boolean> {
  const existing = await getCalendarSettings();

  if (!existing) {
    const { error } = await supabase
      .from('calendar_settings')
      .insert([settings]);

    return !error;
  }

  const { error } = await supabase
    .from('calendar_settings')
    .update(settings)
    .eq('id', existing.id);

  return !error;
}

export async function initiateOAuthFlow(): Promise<string | null> {
  try {
    const response = await fetch(
      `${SUPABASE_URL}/functions/v1/google-oauth-init`,
      {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error('OAuth init error:', response.status, errorText);

      if (response.status === 404) {
        throw new Error('Edge function not deployed. Please deploy google-oauth-init function to Supabase.');
      }

      throw new Error(`Failed to initiate OAuth flow: ${response.status}`);
    }

    const data = await response.json();

    if (data.error) {
      throw new Error(data.error);
    }

    return data.authUrl;
  } catch (error) {
    console.error('Error initiating OAuth:', error);
    throw error;
  }
}

export async function disconnectGoogleCalendar(): Promise<boolean> {
  const settings = await getCalendarSettings();

  if (!settings) {
    return false;
  }

  const { error } = await supabase
    .from('calendar_settings')
    .update({
      google_access_token: '',
      google_refresh_token: '',
      token_expires_at: null,
      sync_enabled: false,
      updated_at: new Date().toISOString(),
    })
    .eq('id', settings.id);

  return !error;
}

export async function triggerManualSync(): Promise<{ success: boolean; message: string }> {
  try {
    const response = await fetch(
      `${SUPABASE_URL}/functions/v1/sync-calendar`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return { success: false, message: data.error || 'Sync failed' };
    }

    return { success: true, message: data.message || 'Sync completed successfully' };
  } catch (error) {
    console.error('Error triggering sync:', error);
    return { success: false, message: 'Failed to trigger sync' };
  }
}

export async function fetchCalendarEvents(
  calendarId: string,
  accessToken: string,
  timeMin: string,
  timeMax: string
): Promise<CalendarEvent[]> {
  try {
    const response = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events?` +
      `timeMin=${encodeURIComponent(timeMin)}&` +
      `timeMax=${encodeURIComponent(timeMax)}&` +
      `singleEvents=true&` +
      `orderBy=startTime`,
      {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Accept': 'application/json',
        },
      }
    );

    if (!response.ok) {
      throw new Error(`Calendar API error: ${response.statusText}`);
    }

    const data = await response.json();
    return data.items || [];
  } catch (error) {
    console.error('Error fetching calendar events:', error);
    return [];
  }
}

export async function createCalendarEvent(
  calendarId: string,
  accessToken: string,
  event: CalendarEvent
): Promise<string | null> {
  try {
    const response = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(event),
      }
    );

    if (!response.ok) {
      throw new Error(`Calendar API error: ${response.statusText}`);
    }

    const data = await response.json();
    return data.id;
  } catch (error) {
    console.error('Error creating calendar event:', error);
    return null;
  }
}

export async function deleteCalendarEvent(
  calendarId: string,
  accessToken: string,
  eventId: string
): Promise<boolean> {
  try {
    const response = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events/${eventId}`,
      {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      }
    );

    return response.ok;
  } catch (error) {
    console.error('Error deleting calendar event:', error);
    return false;
  }
}

export function generateTimeSlots(
  startHour: number,
  endHour: number,
  intervalMinutes: number
): string[] {
  const slots: string[] = [];

  for (let hour = startHour; hour < endHour; hour++) {
    for (let minute = 0; minute < 60; minute += intervalMinutes) {
      if (hour === endHour - 1 && minute >= 60 - intervalMinutes) break;

      const timeString = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
      slots.push(timeString);
    }
  }

  return slots;
}

export function isTimeSlotAvailable(
  slotTime: string,
  slotDate: string,
  durationMinutes: number,
  existingEvents: CalendarEvent[],
  timezone: string = 'Europe/Madrid'
): boolean {
  const [hours, minutes] = slotTime.split(':').map(Number);
  const slotStart = new Date(slotDate);
  slotStart.setHours(hours, minutes, 0, 0);

  const slotEnd = new Date(slotStart);
  slotEnd.setMinutes(slotEnd.getMinutes() + durationMinutes);

  for (const event of existingEvents) {
    const eventStart = new Date(event.start.dateTime);
    const eventEnd = new Date(event.end.dateTime);

    if (
      (slotStart >= eventStart && slotStart < eventEnd) ||
      (slotEnd > eventStart && slotEnd <= eventEnd) ||
      (slotStart <= eventStart && slotEnd >= eventEnd)
    ) {
      return false;
    }
  }

  return true;
}
