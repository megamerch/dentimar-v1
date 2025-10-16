import { X, Mail, Phone, Calendar, Clock, AlertCircle, MessageCircle, CheckCircle, XCircle } from 'lucide-react';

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

interface AppointmentModalProps {
  appointment: Appointment | null;
  onClose: () => void;
  onStatusUpdate: (id: string, status: string, sendWhatsApp: boolean) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export default function AppointmentModal({
  appointment,
  onClose,
  onStatusUpdate,
  onDelete
}: AppointmentModalProps) {
  if (!appointment) return null;

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4"
      onClick={handleBackdropClick}
    >
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 p-6 flex items-center justify-between z-10">
          <h2 className="text-2xl font-bold text-gray-900">Appointment Details</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {appointment.is_admin_override && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-yellow-900">Admin Override</p>
                <p className="text-xs text-yellow-700 mt-1">
                  This appointment was scheduled during a blocked period (2 PM - 4 PM)
                </p>
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
            <div className="flex gap-2 flex-wrap">
              <button
                onClick={() => onStatusUpdate(appointment.id, 'pending', false)}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  appointment.status === 'pending'
                    ? 'bg-yellow-600 text-white'
                    : 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200'
                }`}
              >
                Pending
              </button>
              <button
                onClick={() => onStatusUpdate(appointment.id, 'confirmed', false)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                  appointment.status === 'confirmed'
                    ? 'bg-green-600 text-white'
                    : 'bg-green-100 text-green-800 hover:bg-green-200'
                }`}
              >
                <CheckCircle className="w-4 h-4" />
                Confirmed
              </button>
              <button
                onClick={() => onStatusUpdate(appointment.id, 'cancelled', false)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                  appointment.status === 'cancelled'
                    ? 'bg-red-600 text-white'
                    : 'bg-red-100 text-red-800 hover:bg-red-200'
                }`}
              >
                <XCircle className="w-4 h-4" />
                Cancelled
              </button>
            </div>

            {appointment.patient_phone && (
              <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
                <p className="text-sm font-medium text-gray-700 mb-2">Send WhatsApp Notification</p>
                <div className="flex gap-2">
                  <button
                    onClick={() => onStatusUpdate(appointment.id, 'confirmed', true)}
                    className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Confirm & Send WhatsApp
                  </button>
                  <button
                    onClick={() => onStatusUpdate(appointment.id, 'cancelled', true)}
                    className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Cancel & Send WhatsApp
                  </button>
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Patient Name</label>
            <p className="text-gray-900 font-medium">{appointment.patient_name}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <div className="flex items-center gap-2 text-gray-900">
                <Mail className="w-4 h-4 text-gray-400" />
                <a href={`mailto:${appointment.patient_email}`} className="hover:text-blue-600">
                  {appointment.patient_email}
                </a>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
              <div className="flex items-center gap-2 text-gray-900">
                <Phone className="w-4 h-4 text-gray-400" />
                <a href={`tel:${appointment.patient_phone}`} className="hover:text-blue-600">
                  {appointment.patient_phone}
                </a>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
              <div className="flex items-center gap-2 text-gray-900">
                <Calendar className="w-4 h-4 text-gray-400" />
                {new Date(appointment.appointment_date).toLocaleDateString()}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Time</label>
              <div className="flex items-center gap-2 text-gray-900">
                <Clock className="w-4 h-4 text-gray-400" />
                {appointment.appointment_time}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Service Type</label>
            <p className="text-gray-900">{appointment.service_type}</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Duration</label>
            <p className="text-gray-900">{appointment.duration_minutes} minutes</p>
          </div>

          {appointment.notes && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-gray-900 whitespace-pre-wrap">{appointment.notes}</p>
              </div>
            </div>
          )}

          {appointment.google_calendar_event_id && (
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <CheckCircle className="w-4 h-4 text-green-600" />
              Synced with Google Calendar
            </div>
          )}
        </div>

        <div className="sticky bottom-0 bg-gray-50 border-t border-gray-200 p-6 flex items-center justify-between">
          <button
            onClick={() => {
              if (confirm('Are you sure you want to delete this appointment?')) {
                onDelete(appointment.id);
                onClose();
              }
            }}
            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
          >
            Delete Appointment
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
