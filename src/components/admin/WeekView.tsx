import { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Clock } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface Appointment {
  id: string;
  patient_name: string;
  patient_email: string;
  patient_phone: string;
  appointment_date: string;
  appointment_time: string;
  service_type: string;
  duration_minutes: number;
  status: string;
  notes: string;
  is_admin_override?: boolean;
}

interface Treatment {
  name: string;
  color: string;
}

interface WeekViewProps {
  onAppointmentClick: (appointment: Appointment) => void;
  currentDate: Date;
  onDateChange: (date: Date) => void;
}

export default function WeekView({ onAppointmentClick, currentDate, onDateChange }: WeekViewProps) {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [treatments, setTreatments] = useState<Treatment[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentTime, setCurrentTime] = useState(new Date());

  const timeSlots = generateTimeSlots(8, 20, 30);
  const weekDays = getWeekDays(currentDate);

  useEffect(() => {
    loadData();
    const interval = setInterval(() => setCurrentTime(new Date()), 60000);
    return () => clearInterval(interval);
  }, [currentDate]);

  const loadData = async () => {
    setLoading(true);
    try {
      const weekStart = weekDays[0];
      const weekEnd = weekDays[6];

      const [appointmentsData, treatmentsData] = await Promise.all([
        supabase
          .from('appointment_requests')
          .select('*')
          .gte('appointment_date', weekStart.toISOString().split('T')[0])
          .lte('appointment_date', weekEnd.toISOString().split('T')[0])
          .eq('status', 'confirmed')
          .order('appointment_time', { ascending: true }),
        supabase
          .from('treatments')
          .select('name, color')
          .eq('active', true)
      ]);

      if (appointmentsData.data) setAppointments(appointmentsData.data);
      if (treatmentsData.data) setTreatments(treatmentsData.data);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const navigateWeek = (direction: 'prev' | 'next') => {
    const newDate = new Date(currentDate);
    newDate.setDate(newDate.getDate() + (direction === 'next' ? 7 : -7));
    onDateChange(newDate);
  };

  const getTreatmentColor = (serviceName: string): string => {
    const treatment = treatments.find(t => t.name === serviceName);
    return treatment?.color || '#3B82F6';
  };

  const getAppointmentsForDayAndTime = (day: Date, time: string): Appointment[] => {
    const dateStr = day.toISOString().split('T')[0];
    return appointments.filter(apt => {
      if (apt.appointment_date !== dateStr) return false;
      const aptTime = apt.appointment_time.substring(0, 5);
      return aptTime === time;
    });
  };

  const isTimeSlotBlocked = (time: string): boolean => {
    const [hours] = time.split(':').map(Number);
    return hours >= 14 && hours < 16;
  };

  const getCurrentTimePosition = (): number | null => {
    const now = currentTime;
    const hours = now.getHours();
    const minutes = now.getMinutes();

    if (hours < 8 || hours >= 20) return null;

    const totalMinutes = (hours - 8) * 60 + minutes;
    const slotHeight = 48;
    const totalSlots = (20 - 8) * 2;
    return (totalMinutes / 30) * slotHeight;
  };

  const isToday = (day: Date): boolean => {
    const today = new Date();
    return day.toDateString() === today.toDateString();
  };

  const currentTimePosition = getCurrentTimePosition();

  return (
    <div className="bg-white rounded-lg shadow">
      <div className="p-4 border-b border-gray-200 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Clock className="w-5 h-5 text-blue-600" />
          <h3 className="text-lg font-semibold text-gray-900">Week View</h3>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => onDateChange(new Date())}
            className="px-3 py-1.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
          >
            Today
          </button>
          <button
            onClick={() => navigateWeek('prev')}
            className="p-1.5 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            onClick={() => navigateWeek('next')}
            className="p-1.5 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="p-12 text-center text-gray-500">Loading week view...</div>
      ) : (
        <div className="overflow-x-auto">
          <div className="min-w-[900px]">
            <div className="grid grid-cols-8 border-b border-gray-200">
              <div className="p-3 text-xs font-medium text-gray-500 uppercase tracking-wider bg-gray-50">
                Time
              </div>
              {weekDays.map((day, index) => {
                const dayAppointments = appointments.filter(
                  apt => apt.appointment_date === day.toISOString().split('T')[0]
                );
                return (
                  <div
                    key={index}
                    className={`p-3 text-center border-l border-gray-200 ${
                      isToday(day) ? 'bg-blue-50' : 'bg-gray-50'
                    }`}
                  >
                    <div className={`text-xs font-semibold uppercase ${
                      isToday(day) ? 'text-blue-600' : 'text-gray-700'
                    }`}>
                      {day.toLocaleDateString('en-US', { weekday: 'short' })}
                    </div>
                    <div className={`text-lg font-bold ${
                      isToday(day) ? 'text-blue-600' : 'text-gray-900'
                    }`}>
                      {day.getDate()}
                    </div>
                    <div className="text-xs text-gray-500 mt-0.5">
                      {dayAppointments.length} appts
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="relative">
              <div className="max-h-[600px] overflow-y-auto">
                {timeSlots.map((time, timeIndex) => {
                  const isBlocked = isTimeSlotBlocked(time);
                  return (
                    <div key={time} className="grid grid-cols-8 border-b border-gray-100">
                      <div className="p-2 text-xs text-gray-500 font-medium bg-gray-50 flex items-center justify-center">
                        {time}
                      </div>
                      {weekDays.map((day, dayIndex) => {
                        const dayAppointments = getAppointmentsForDayAndTime(day, time);
                        return (
                          <div
                            key={`${dayIndex}-${time}`}
                            className={`min-h-[48px] border-l border-gray-100 p-1 ${
                              isBlocked ? 'bg-gray-100' : ''
                            } ${isToday(day) ? 'bg-blue-50 bg-opacity-30' : ''}`}
                          >
                            {dayAppointments.map((apt) => (
                              <button
                                key={apt.id}
                                onClick={() => onAppointmentClick(apt)}
                                className="w-full text-left p-1.5 rounded text-xs truncate mb-1 hover:opacity-90 transition-opacity"
                                style={{
                                  backgroundColor: getTreatmentColor(apt.service_type),
                                  color: 'white'
                                }}
                                title={`${apt.appointment_time} - ${apt.patient_name} - ${apt.service_type}`}
                              >
                                <div className="font-medium truncate">{apt.patient_name}</div>
                                <div className="text-[10px] opacity-90 truncate">{apt.service_type}</div>
                              </button>
                            ))}
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>

              {currentTimePosition !== null && (
                <div
                  className="absolute left-0 right-0 border-t-2 border-red-500 pointer-events-none z-10"
                  style={{ top: `${currentTimePosition + 56}px` }}
                >
                  <div className="absolute -left-1 -top-1 w-2 h-2 bg-red-500 rounded-full"></div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function getWeekDays(date: Date): Date[] {
  const current = new Date(date);
  const day = current.getDay();
  const diff = current.getDate() - day;
  const sunday = new Date(current.setDate(diff));

  const week: Date[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(sunday);
    d.setDate(sunday.getDate() + i);
    week.push(d);
  }
  return week;
}

function generateTimeSlots(startHour: number, endHour: number, intervalMinutes: number): string[] {
  const slots: string[] = [];
  for (let hour = startHour; hour < endHour; hour++) {
    for (let minute = 0; minute < 60; minute += intervalMinutes) {
      slots.push(`${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`);
    }
  }
  return slots;
}
