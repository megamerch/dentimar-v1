import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import AdminLayout from '../../components/admin/AdminLayout';
import ProtectedRoute from '../../components/admin/ProtectedRoute';
import CreateAppointmentModal from '../../components/admin/CreateAppointmentModal';
import { Calendar, Mail, Phone, Clock, Trash2, CheckCircle, XCircle, MessageCircle, Plus } from 'lucide-react';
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
  notes: string;
  status: string;
  created_at: string;
  google_calendar_event_id?: string;
}

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
  const [filter, setFilter] = useState<string>('all');
  const [sendingWhatsApp, setSendingWhatsApp] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);

  useEffect(() => {
    loadAppointments();
  }, []);

  const loadAppointments = async () => {
    try {
      const { data, error } = await supabase
        .from('appointment_requests')
        .select('*')
        .order('appointment_date', { ascending: true })
        .order('appointment_time', { ascending: true });

      if (error) throw error;
      setAppointments(data || []);
    } catch (error) {
      console.error('Error loading appointments:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (id: string, status: string, sendWhatsApp: boolean = false) => {
    try {
      const appointment = appointments.find(a => a.id === id);
      if (!appointment) return;

      const updates: any = { status };

      if (status === 'confirmed') {
        const eventId = await syncToGoogleCalendar(appointment);
        if (eventId) {
          updates.google_calendar_event_id = eventId;
        }
      } else if (status === 'cancelled' && appointment.google_calendar_event_id) {
        await removeFromGoogleCalendar(appointment);
        updates.google_calendar_event_id = null;
      }

      const { error } = await supabase
        .from('appointment_requests')
        .update(updates)
        .eq('id', id);

      if (error) throw error;

      setAppointments(appointments.map(apt =>
        apt.id === id ? { ...apt, ...updates } : apt
      ));
      if (selectedAppointment?.id === id) {
        setSelectedAppointment({ ...selectedAppointment, ...updates });
      }

      if (sendWhatsApp && selectedAppointment) {
        await sendWhatsAppNotification(selectedAppointment, status);
      }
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
    if (!confirm('Are you sure you want to delete this appointment?')) return;

    try {
      const appointment = appointments.find(a => a.id === id);
      if (appointment?.google_calendar_event_id) {
        await removeFromGoogleCalendar(appointment);
      }

      const { error } = await supabase
        .from('appointment_requests')
        .delete()
        .eq('id', id);

      if (error) throw error;
      setAppointments(appointments.filter(a => a.id !== id));
      if (selectedAppointment?.id === id) setSelectedAppointment(null);
    } catch (error) {
      console.error('Error deleting appointment:', error);
      alert('Failed to delete appointment');
    }
  };

  const filteredAppointments = appointments.filter(apt =>
    filter === 'all' || apt.status === filter
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'confirmed': return 'bg-green-100 text-green-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <ProtectedRoute>
      <AdminLayout currentPage="appointments">
        <div className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex gap-2 flex-wrap">
            {['all', 'pending', 'confirmed', 'cancelled'].map((status) => (
              <button
                key={status}
                onClick={() => setFilter(status)}
                className={`px-4 py-2 rounded-lg font-medium transition-colors capitalize ${
                  filter === status
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-gray-700 hover:bg-gray-50'
                }`}
              >
                {status} ({appointments.filter(a => status === 'all' || a.status === status).length})
              </button>
            ))}
          </div>
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium"
          >
            <Plus className="w-4 h-4" />
            New Appointment
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow">
              <div className="p-4 border-b border-gray-200">
                <h3 className="font-semibold text-gray-900">Appointments ({filteredAppointments.length})</h3>
              </div>
              <div className="divide-y divide-gray-200 max-h-[calc(100vh-340px)] overflow-y-auto">
                {loading ? (
                  <div className="p-8 text-center text-gray-500">Loading...</div>
                ) : filteredAppointments.length === 0 ? (
                  <div className="p-8 text-center text-gray-500">No appointments found</div>
                ) : (
                  filteredAppointments.map((appointment) => (
                    <button
                      key={appointment.id}
                      onClick={() => setSelectedAppointment(appointment)}
                      className={`w-full text-left p-4 hover:bg-gray-50 transition-colors ${
                        selectedAppointment?.id === appointment.id ? 'bg-blue-50' : ''
                      }`}
                    >
                      <p className="font-medium text-gray-900">{appointment.patient_name}</p>
                      <p className="text-sm text-gray-600">{appointment.service_type}</p>
                      <div className="flex items-center gap-2 mt-2">
                        <span className={`text-xs px-2 py-1 rounded-full ${getStatusColor(appointment.status)}`}>
                          {appointment.status}
                        </span>
                        <span className="text-xs text-gray-500">
                          {new Date(appointment.appointment_date).toLocaleDateString()}
                        </span>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>

          <div className="lg:col-span-2">
            {selectedAppointment ? (
              <div className="bg-white rounded-lg shadow">
                <div className="p-6 border-b border-gray-200 flex items-center justify-between">
                  <h3 className="text-xl font-semibold text-gray-900">Appointment Details</h3>
                  <button
                    onClick={() => deleteAppointment(selectedAppointment.id)}
                    className="text-red-600 hover:bg-red-50 p-2 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
                <div className="p-6 space-y-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                    <div className="flex gap-2 flex-wrap">
                      <button
                        onClick={() => updateStatus(selectedAppointment.id, 'pending')}
                        className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                          selectedAppointment.status === 'pending'
                            ? 'bg-yellow-600 text-white'
                            : 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200'
                        }`}
                      >
                        Pending
                      </button>
                      <button
                        onClick={() => updateStatus(selectedAppointment.id, 'confirmed')}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                          selectedAppointment.status === 'confirmed'
                            ? 'bg-green-600 text-white'
                            : 'bg-green-100 text-green-800 hover:bg-green-200'
                        }`}
                      >
                        <CheckCircle className="w-4 h-4" />
                        Confirmed
                      </button>
                      <button
                        onClick={() => updateStatus(selectedAppointment.id, 'cancelled')}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                          selectedAppointment.status === 'cancelled'
                            ? 'bg-red-600 text-white'
                            : 'bg-red-100 text-red-800 hover:bg-red-200'
                        }`}
                      >
                        <XCircle className="w-4 h-4" />
                        Cancelled
                      </button>
                    </div>

                    {selectedAppointment.patient_phone && (
                      <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
                        <p className="text-sm font-medium text-gray-700 mb-2">Send WhatsApp Notification</p>
                        <div className="flex gap-2">
                          <button
                            onClick={() => updateStatus(selectedAppointment.id, 'confirmed', true)}
                            disabled={sendingWhatsApp}
                            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            <MessageCircle className="w-4 h-4" />
                            {sendingWhatsApp ? 'Sending...' : 'Confirm & Send WhatsApp'}
                          </button>
                          <button
                            onClick={() => updateStatus(selectedAppointment.id, 'cancelled', true)}
                            disabled={sendingWhatsApp}
                            className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            <MessageCircle className="w-4 h-4" />
                            {sendingWhatsApp ? 'Sending...' : 'Cancel & Send WhatsApp'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Patient Name</label>
                    <p className="text-gray-900">{selectedAppointment.patient_name}</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                      <div className="flex items-center gap-2 text-gray-900">
                        <Mail className="w-4 h-4 text-gray-400" />
                        <a href={`mailto:${selectedAppointment.patient_email}`} className="hover:text-blue-600">
                          {selectedAppointment.patient_email}
                        </a>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                      <div className="flex items-center gap-2 text-gray-900">
                        <Phone className="w-4 h-4 text-gray-400" />
                        <a href={`tel:${selectedAppointment.patient_phone}`} className="hover:text-blue-600">
                          {selectedAppointment.patient_phone}
                        </a>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                      <div className="flex items-center gap-2 text-gray-900">
                        <Calendar className="w-4 h-4 text-gray-400" />
                        {new Date(selectedAppointment.appointment_date).toLocaleDateString()}
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Time</label>
                      <div className="flex items-center gap-2 text-gray-900">
                        <Clock className="w-4 h-4 text-gray-400" />
                        {selectedAppointment.appointment_time}
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Service Type</label>
                    <p className="text-gray-900">{selectedAppointment.service_type}</p>
                  </div>

                  {selectedAppointment.notes && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                      <div className="bg-gray-50 p-4 rounded-lg">
                        <p className="text-gray-900 whitespace-pre-wrap">{selectedAppointment.notes}</p>
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Requested</label>
                    <p className="text-gray-600">{new Date(selectedAppointment.created_at).toLocaleString()}</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-lg shadow p-12 text-center">
                <Calendar className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500">Select an appointment to view details</p>
              </div>
            )}
          </div>
        </div>

        <CreateAppointmentModal
          isOpen={showCreateModal}
          onClose={() => setShowCreateModal(false)}
          onSuccess={() => {
            loadAppointments();
            alert('Appointment created successfully!');
          }}
        />
      </AdminLayout>
    </ProtectedRoute>
  );
}
