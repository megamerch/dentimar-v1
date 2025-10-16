import { useState, useEffect } from 'react';
import { X, Calendar, Clock, User, Mail, Phone, FileText, AlertCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { getBlockedTimeSlots } from '../../lib/timeSlots';

interface Treatment {
  id: string;
  name: string;
  duration_minutes: number;
  buffer_minutes: number;
  color: string;
}

interface BlockedTimeSlot {
  id: string;
  start_time: string;
  end_time: string;
  days_of_week: number[];
  reason: string;
  block_website_bookings: boolean;
  active: boolean;
}

interface CreateAppointmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  preselectedDate?: string;
  preselectedTime?: string;
}

export default function CreateAppointmentModal({
  isOpen,
  onClose,
  onSuccess,
  preselectedDate,
  preselectedTime
}: CreateAppointmentModalProps) {
  const [formData, setFormData] = useState({
    patientName: '',
    patientEmail: '',
    patientPhone: '',
    appointmentDate: preselectedDate || '',
    appointmentTime: preselectedTime || '',
    treatmentId: '',
    notes: '',
    isAdminOverride: false
  });

  const [treatments, setTreatments] = useState<Treatment[]>([]);
  const [blockedSlots, setBlockedSlots] = useState<BlockedTimeSlot[]>([]);
  const [loading, setLoading] = useState(false);
  const [showOverrideWarning, setShowOverrideWarning] = useState(false);

  useEffect(() => {
    if (isOpen) {
      loadTreatments();
      loadBlockedSlots();
      setFormData({
        patientName: '',
        patientEmail: '',
        patientPhone: '',
        appointmentDate: preselectedDate || '',
        appointmentTime: preselectedTime || '',
        treatmentId: '',
        notes: '',
        isAdminOverride: false
      });
    }
  }, [isOpen, preselectedDate, preselectedTime]);

  useEffect(() => {
    checkIfBlockedTime();
  }, [formData.appointmentDate, formData.appointmentTime]);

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

  const loadBlockedSlots = async () => {
    const slots = await getBlockedTimeSlots();
    setBlockedSlots(slots);
  };

  const checkIfBlockedTime = () => {
    if (!formData.appointmentDate || !formData.appointmentTime) {
      setShowOverrideWarning(false);
      return;
    }

    const selectedDate = new Date(formData.appointmentDate);
    const dayOfWeek = selectedDate.getDay();
    const [hours, minutes] = formData.appointmentTime.split(':').map(Number);
    const timeInMinutes = hours * 60 + minutes;

    for (const block of blockedSlots) {
      if (!block.block_website_bookings) continue;
      if (!block.days_of_week.includes(dayOfWeek)) continue;

      const [startHours, startMinutes] = block.start_time.split(':').map(Number);
      const [endHours, endMinutes] = block.end_time.split(':').map(Number);
      const startTimeInMinutes = startHours * 60 + startMinutes;
      const endTimeInMinutes = endHours * 60 + endMinutes;

      if (timeInMinutes >= startTimeInMinutes && timeInMinutes < endTimeInMinutes) {
        setShowOverrideWarning(true);
        setFormData(prev => ({ ...prev, isAdminOverride: true }));
        return;
      }
    }

    setShowOverrideWarning(false);
    setFormData(prev => ({ ...prev, isAdminOverride: false }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const selectedTreatment = treatments.find(t => t.id === formData.treatmentId);

      if (!selectedTreatment) {
        alert('Please select a treatment');
        setLoading(false);
        return;
      }

      const { error } = await supabase
        .from('appointment_requests')
        .insert([
          {
            full_name: formData.patientName,
            email: formData.patientEmail,
            phone_number: formData.patientPhone,
            existing_patient: 'new',
            date_of_birth: '1990-01-01',
            id_type: 'NIE',
            id_number: 'N/A',
            preferred_date: formData.appointmentDate,
            preferred_time: formData.appointmentTime,
            additional_info: formData.notes,
            patient_name: formData.patientName,
            patient_email: formData.patientEmail,
            patient_phone: formData.patientPhone,
            appointment_date: formData.appointmentDate,
            appointment_time: formData.appointmentTime,
            service_type: selectedTreatment.name,
            duration_minutes: selectedTreatment.duration_minutes,
            notes: formData.notes,
            status: 'confirmed',
            is_admin_override: formData.isAdminOverride
          }
        ]);

      if (error) throw error;

      onSuccess();
      onClose();
    } catch (error) {
      console.error('Error creating appointment:', error);
      alert('Failed to create appointment. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  if (!isOpen) return null;

  const timeSlots = generateTimeSlots(8, 20, 15);

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4"
      onClick={handleBackdropClick}
    >
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 p-6 flex items-center justify-between z-10">
          <h2 className="text-2xl font-bold text-gray-900">Create New Appointment</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {showOverrideWarning && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-yellow-900">Admin Override Required</p>
                <p className="text-xs text-yellow-700 mt-1">
                  This time slot is during a blocked period (2 PM - 4 PM). This appointment will be marked as an admin override.
                </p>
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <div className="flex items-center gap-2">
                <User className="w-4 h-4" />
                Patient Name *
              </div>
            </label>
            <input
              type="text"
              required
              value={formData.patientName}
              onChange={(e) => setFormData({ ...formData, patientName: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Enter patient name"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4" />
                  Email *
                </div>
              </label>
              <input
                type="email"
                required
                value={formData.patientEmail}
                onChange={(e) => setFormData({ ...formData, patientEmail: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="patient@example.com"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4" />
                  Phone *
                </div>
              </label>
              <input
                type="tel"
                required
                value={formData.patientPhone}
                onChange={(e) => setFormData({ ...formData, patientPhone: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="+34 123 456 789"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  Date *
                </div>
              </label>
              <input
                type="date"
                required
                value={formData.appointmentDate}
                onChange={(e) => setFormData({ ...formData, appointmentDate: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  Time *
                </div>
              </label>
              <select
                required
                value={formData.appointmentTime}
                onChange={(e) => setFormData({ ...formData, appointmentTime: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Select time</option>
                {timeSlots.map(time => (
                  <option key={time} value={time}>{time}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4" />
                Treatment Type *
              </div>
            </label>
            <select
              required
              value={formData.treatmentId}
              onChange={(e) => setFormData({ ...formData, treatmentId: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Select treatment</option>
              {treatments.map((treatment) => (
                <option key={treatment.id} value={treatment.id}>
                  {treatment.name} ({treatment.duration_minutes} min)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Notes (Optional)
            </label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows={4}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
              placeholder="Add any additional notes or special requirements..."
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Creating...' : 'Create Appointment'}
            </button>
          </div>
        </form>
      </div>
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
