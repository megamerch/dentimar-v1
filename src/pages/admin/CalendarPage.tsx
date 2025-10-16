import { useState, useEffect } from 'react';
import { Calendar, Search, Filter, Plus } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import AdminLayout from '../../components/admin/AdminLayout';
import ProtectedRoute from '../../components/admin/ProtectedRoute';
import CalendarView from '../../components/admin/CalendarView';
import WeekView from '../../components/admin/WeekView';
import DayView from '../../components/admin/DayView';
import AppointmentModal from '../../components/admin/AppointmentModal';
import CreateAppointmentModal from '../../components/admin/CreateAppointmentModal';
import { sendWhatsAppMessage, formatAppointmentApprovalMessage, formatAppointmentCancellationMessage } from '../../lib/whatsapp';
import { getCalendarSettings, createCalendarEvent, deleteCalendarEvent } from '../../lib/googleCalendar';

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
  google_calendar_event_id?: string;
}

interface Treatment {
  id: string;
  name: string;
  color: string;
}

type ViewMode = 'month' | 'week' | 'day';

export default function CalendarPage() {
  const [viewMode, setViewMode] = useState<ViewMode>('week');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
  const [treatments, setTreatments] = useState<Treatment[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTreatment, setSelectedTreatment] = useState<string>('all');
  const [sendingWhatsApp, setSendingWhatsApp] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    loadTreatments();
  }, []);

  const loadTreatments = async () => {
    try {
      const { data, error } = await supabase
        .from('treatments')
        .select('*')
        .eq('active', true)
        .order('name');

      if (error) throw error;
      setTreatments(data || []);
    } catch (error) {
      console.error('Error loading treatments:', error);
    }
  };

  const updateStatus = async (id: string, status: string, sendWhatsApp: boolean = false) => {
    try {
      if (!selectedAppointment) return;

      const updates: any = { status };

      if (status === 'confirmed') {
        const eventId = await syncToGoogleCalendar(selectedAppointment);
        if (eventId) {
          updates.google_calendar_event_id = eventId;
        }
      } else if (status === 'cancelled' && selectedAppointment.google_calendar_event_id) {
        await removeFromGoogleCalendar(selectedAppointment);
        updates.google_calendar_event_id = null;
      }

      const { error } = await supabase
        .from('appointment_requests')
        .update(updates)
        .eq('id', id);

      if (error) throw error;

      if (selectedAppointment) {
        setSelectedAppointment({ ...selectedAppointment, ...updates });
      }

      if (sendWhatsApp && selectedAppointment) {
        await sendWhatsAppNotification(selectedAppointment, status);
      }

      setSelectedAppointment(null);
    } catch (error) {
      console.error('Error updating status:', error);
      alert('Failed to update status');
    }
  };

  const syncToGoogleCalendar = async (appointment: Appointment): Promise<string | null> => {
    try {
      const settings = await getCalendarSettings();

      if (!settings || !settings.sync_enabled || !settings.google_access_token) {
        return null;
      }

      const startDateTime = new Date(`${appointment.appointment_date}T${appointment.appointment_time}:00`);
      const endDateTime = new Date(startDateTime);
      endDateTime.setMinutes(endDateTime.getMinutes() + (appointment.duration_minutes || 30));

      const event = {
        summary: `${appointment.service_type} - ${appointment.patient_name}`,
        description: `Patient: ${appointment.patient_name}\nEmail: ${appointment.patient_email}\nPhone: ${appointment.patient_phone}\nNotes: ${appointment.notes || 'None'}`,
        start: {
          dateTime: startDateTime.toISOString(),
          timeZone: settings.timezone,
        },
        end: {
          dateTime: endDateTime.toISOString(),
          timeZone: settings.timezone,
        },
      };

      const eventId = await createCalendarEvent(
        settings.google_calendar_id,
        settings.google_access_token,
        event
      );

      return eventId;
    } catch (error) {
      console.error('Error syncing to Google Calendar:', error);
      return null;
    }
  };

  const removeFromGoogleCalendar = async (appointment: Appointment): Promise<void> => {
    try {
      const settings = await getCalendarSettings();

      if (!settings || !settings.google_access_token || !appointment.google_calendar_event_id) {
        return;
      }

      await deleteCalendarEvent(
        settings.google_calendar_id,
        settings.google_access_token,
        appointment.google_calendar_event_id
      );
    } catch (error) {
      console.error('Error removing from Google Calendar:', error);
    }
  };

  const sendWhatsAppNotification = async (appointment: Appointment, status: string) => {
    if (!appointment.patient_phone) {
      alert('No phone number available for this patient');
      return;
    }

    setSendingWhatsApp(true);
    try {
      let message = '';
      if (status === 'confirmed') {
        message = formatAppointmentApprovalMessage(
          appointment.patient_name,
          appointment.service_type,
          appointment.appointment_date,
          appointment.appointment_time
        );
      } else if (status === 'cancelled') {
        message = formatAppointmentCancellationMessage(
          appointment.patient_name,
          appointment.service_type,
          appointment.appointment_date,
          appointment.appointment_time
        );
      }

      const success = await sendWhatsAppMessage(appointment.patient_phone, message);

      if (success) {
        alert('WhatsApp message sent successfully!');
      } else {
        alert('Failed to send WhatsApp message. Please check your WhatsApp API configuration.');
      }
    } catch (error) {
      console.error('Error sending WhatsApp:', error);
      alert('Error sending WhatsApp message');
    } finally {
      setSendingWhatsApp(false);
    }
  };

  const deleteAppointment = async (id: string) => {
    try {
      const { error } = await supabase
        .from('appointment_requests')
        .delete()
        .eq('id', id);

      if (error) throw error;
    } catch (error) {
      console.error('Error deleting appointment:', error);
      alert('Failed to delete appointment');
    }
  };

  return (
    <ProtectedRoute>
      <AdminLayout currentPage="calendar-view">
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow p-4">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  onClick={() => setViewMode('month')}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    viewMode === 'month'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Month
                </button>
                <button
                  onClick={() => setViewMode('week')}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    viewMode === 'week'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Week
                </button>
                <button
                  onClick={() => setViewMode('day')}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    viewMode === 'day'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Day
                </button>
                <div className="h-8 w-px bg-gray-300 mx-1"></div>
                <button
                  onClick={() => setShowCreateModal(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium"
                >
                  <Plus className="w-4 h-4" />
                  New Appointment
                </button>
              </div>

              <div className="flex flex-col md:flex-row gap-3">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search patients..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div className="relative">
                  <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <select
                    value={selectedTreatment}
                    onChange={(e) => setSelectedTreatment(e.target.value)}
                    className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none bg-white"
                  >
                    <option value="all">All Treatments</option>
                    {treatments.map((treatment) => (
                      <option key={treatment.id} value={treatment.name}>
                        {treatment.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-4 text-xs text-gray-600">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                <span>Business Hours: 8 AM - 8 PM</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-gray-200 rounded"></div>
                <span>Blocked: 2 PM - 4 PM (Admin can override)</span>
              </div>
            </div>
          </div>

          {viewMode === 'month' && (
            <CalendarView key={refreshKey} />
          )}

          {viewMode === 'week' && (
            <WeekView
              key={refreshKey}
              onAppointmentClick={setSelectedAppointment}
              currentDate={currentDate}
              onDateChange={setCurrentDate}
            />
          )}

          {viewMode === 'day' && (
            <DayView
              key={refreshKey}
              onAppointmentClick={setSelectedAppointment}
              currentDate={currentDate}
              onDateChange={setCurrentDate}
            />
          )}
        </div>

        <AppointmentModal
          appointment={selectedAppointment}
          onClose={() => setSelectedAppointment(null)}
          onStatusUpdate={updateStatus}
          onDelete={deleteAppointment}
        />

        <CreateAppointmentModal
          isOpen={showCreateModal}
          onClose={() => setShowCreateModal(false)}
          onSuccess={() => {
            setRefreshKey(prev => prev + 1);
            alert('Appointment created successfully!');
          }}
        />
      </AdminLayout>
    </ProtectedRoute>
  );
}
