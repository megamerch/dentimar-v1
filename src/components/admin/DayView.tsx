import { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Calendar, AlertCircle } from 'lucide-react';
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

interface DayViewProps {
  onAppointmentClick: (appointment: Appointment) => void;
  currentDate: Date;
  onDateChange: (date: Date) => void;
}

export default function DayView({ onAppointmentClick, currentDate, onDateChange }: DayViewProps) {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [treatments, setTreatments] = useState<Treatment[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentTime, setCurrentTime] = useState(new Date());

  const timeSlots = generateTimeSlots(8, 20, 15);

  useEffect(() => {
    loadData();
    const interval = setInterval(() => setCurrentTime(new Date()), 60000);
    return () => clearInterval(interval);
  }, [currentDate]);

  const loadData = async () => {
    setLoading(true);
    try {
      const dateStr = currentDate.toISOString().split('T')[0];

      const [appointmentsData, treatmentsData] = await Promise.all([
        supabase
          .from('appointment_requests')
          .select('*')
          .eq('appointment_date', dateStr)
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

  const navigateDay = (direction: 'prev' | 'next') => {
    const newDate = new Date(currentDate);
    newDate.setDate(newDate.getDate() + (direction === 'next' ? 1 : -1));
    onDateChange(newDate);
  };

  const getTreatmentColor = (serviceName: string): string => {
    const treatment = treatments.find(t => t.name === serviceName);
    return treatment?.color || '#3B82F6';
  };

  const getAppointmentForTimeSlot = (time: string): Appointment | null => {
    return appointments.find(apt => {
      const aptTime = apt.appointment_time.substring(0, 5);
      return aptTime === time;
    }) || null;
  };

  const isTimeSlotBlocked = (time: string): boolean => {
    const [hours] = time.split(':').map(Number);
    return hours >= 14 && hours < 16;
  };

  const getCurrentTimePosition = (): number | null => {
    const now = currentTime;
    const today = new Date();

    if (currentDate.toDateString() !== today.toDateString()) return null;

    const hours = now.getHours();
    const minutes = now.getMinutes();

    if (hours < 8 || hours >= 20) return null;

    const totalMinutes = (hours - 8) * 60 + minutes;
    const slotHeight = 60;
    return (totalMinutes / 15) * slotHeight;
  };

  const isToday = (): boolean => {
    const today = new Date();
    return currentDate.toDateString() === today.toDateString();
  };

  const getTotalScheduledMinutes = (): number => {
    return appointments.reduce((total, apt) => total + (apt.duration_minutes || 30), 0);
  };

  const currentTimePosition = getCurrentTimePosition();
  const totalScheduledHours = (getTotalScheduledMinutes() / 60).toFixed(1);

  return (
    <div className="bg-white rounded-lg shadow">
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <Calendar className="w-5 h-5 text-blue-600" />
            <div>
              <h3 className="text-lg font-semibold text-gray-900">
                {currentDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
              </h3>
              <p className="text-sm text-gray-500 mt-0.5">
                {appointments.length} appointments • {totalScheduledHours} hours scheduled
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => onDateChange(new Date())}
              className="px-3 py-1.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Today
            </button>
            <button
              onClick={() => navigateDay('prev')}
              className="p-1.5 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={() => navigateDay('next')}
              className="p-1.5 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-gray-100 border border-gray-300 rounded"></div>
            <span className="text-gray-600">Blocked Period (2 PM - 4 PM)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-green-50 border border-green-200 rounded"></div>
            <span className="text-gray-600">Available</span>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="p-12 text-center text-gray-500">Loading day view...</div>
      ) : (
        <div className="relative">
          <div className="max-h-[700px] overflow-y-auto">
            <div className="p-4">
              {timeSlots.map((time) => {
                const appointment = getAppointmentForTimeSlot(time);
                const isBlocked = isTimeSlotBlocked(time);

                return (
                  <div key={time} className="flex gap-3 mb-2">
                    <div className="w-16 flex-shrink-0 text-xs text-gray-500 font-medium pt-1">
                      {time}
                    </div>
                    <div className={`flex-1 min-h-[56px] rounded-lg border-2 ${
                      appointment
                        ? 'border-transparent'
                        : isBlocked
                        ? 'border-gray-200 bg-gray-100'
                        : 'border-dashed border-gray-200 bg-green-50 bg-opacity-30'
                    }`}>
                      {appointment ? (
                        <button
                          onClick={() => onAppointmentClick(appointment)}
                          className="w-full text-left p-3 rounded-lg hover:shadow-md transition-shadow"
                          style={{
                            backgroundColor: getTreatmentColor(appointment.service_type),
                            color: 'white'
                          }}
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="font-semibold text-sm">{appointment.patient_name}</div>
                              <div className="text-xs opacity-90 mt-0.5">{appointment.service_type}</div>
                              <div className="text-xs opacity-75 mt-1">
                                {appointment.duration_minutes} min • {appointment.patient_phone}
                              </div>
                            </div>
                            {appointment.is_admin_override && (
                              <div className="bg-white bg-opacity-20 px-2 py-0.5 rounded text-[10px] font-medium flex items-center gap-1">
                                <AlertCircle className="w-3 h-3" />
                                Override
                              </div>
                            )}
                          </div>
                          {appointment.notes && (
                            <div className="text-xs opacity-75 mt-2 italic truncate">
                              Note: {appointment.notes}
                            </div>
                          )}
                        </button>
                      ) : isBlocked ? (
                        <div className="p-3 text-center">
                          <span className="text-xs text-gray-500">Blocked Period</span>
                        </div>
                      ) : (
                        <div className="p-3 text-center">
                          <span className="text-xs text-gray-400">Available</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {currentTimePosition !== null && (
            <div
              className="absolute left-0 right-0 border-t-2 border-red-500 pointer-events-none z-10"
              style={{ top: `${currentTimePosition + 56}px` }}
            >
              <div className="absolute left-20 -top-3 bg-red-500 text-white text-xs px-2 py-0.5 rounded-full font-medium">
                Now
              </div>
              <div className="absolute left-16 -top-1 w-2 h-2 bg-red-500 rounded-full"></div>
            </div>
          )}
        </div>
      )}
    </div>
  );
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
