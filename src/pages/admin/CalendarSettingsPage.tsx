import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import AdminLayout from '../../components/admin/AdminLayout';
import ProtectedRoute from '../../components/admin/ProtectedRoute';
import { Calendar, Clock, Save, RefreshCw, AlertCircle, CheckCircle, Settings, Link as LinkIcon, Unlink } from 'lucide-react';
import { initiateOAuthFlow, disconnectGoogleCalendar, triggerManualSync } from '../../lib/googleCalendar';

interface CalendarSettings {
  id: string;
  google_calendar_id: string;
  google_access_token: string;
  google_refresh_token: string;
  token_expires_at: string;
  last_sync_at: string;
  sync_enabled: boolean;
  timezone: string;
}

interface AvailabilityRule {
  id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  is_available: boolean;
}

export default function CalendarSettingsPage() {
  const [settings, setSettings] = useState<CalendarSettings | null>(null);
  const [availabilityRules, setAvailabilityRules] = useState<AvailabilityRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [formData, setFormData] = useState({
    google_calendar_id: '',
    sync_enabled: false,
    timezone: 'Europe/Madrid',
  });

  const daysOfWeek = [
    { value: 0, label: 'Sunday' },
    { value: 1, label: 'Monday' },
    { value: 2, label: 'Tuesday' },
    { value: 3, label: 'Wednesday' },
    { value: 4, label: 'Thursday' },
    { value: 5, label: 'Friday' },
    { value: 6, label: 'Saturday' },
  ];

  useEffect(() => {
    loadSettings();
    loadAvailabilityRules();
  }, []);

  const loadSettings = async () => {
    try {
      const { data, error } = await supabase
        .from('calendar_settings')
        .select('*')
        .maybeSingle();

      if (error) throw error;

      if (data) {
        setSettings(data);
        setFormData({
          google_calendar_id: data.google_calendar_id || '',
          sync_enabled: data.sync_enabled || false,
          timezone: data.timezone || 'Europe/Madrid',
        });
      }
    } catch (error) {
      console.error('Error loading settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadAvailabilityRules = async () => {
    try {
      const { data, error } = await supabase
        .from('availability_rules')
        .select('*')
        .order('day_of_week');

      if (error) throw error;
      setAvailabilityRules(data || []);
    } catch (error) {
      console.error('Error loading availability rules:', error);
    }
  };

  const handleSaveSettings = async () => {
    setSaving(true);
    setMessage(null);

    try {
      if (settings) {
        const { error } = await supabase
          .from('calendar_settings')
          .update(formData)
          .eq('id', settings.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('calendar_settings')
          .insert([formData]);

        if (error) throw error;
      }

      await loadSettings();
      setMessage({ type: 'success', text: 'Settings saved successfully!' });
    } catch (error) {
      console.error('Error saving settings:', error);
      setMessage({ type: 'error', text: 'Failed to save settings' });
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateAvailability = async (ruleId: string, updates: Partial<AvailabilityRule>) => {
    try {
      const { error } = await supabase
        .from('availability_rules')
        .update(updates)
        .eq('id', ruleId);

      if (error) throw error;
      await loadAvailabilityRules();
    } catch (error) {
      console.error('Error updating availability:', error);
      alert('Failed to update availability');
    }
  };

  const handleConnectCalendar = async () => {
    setConnecting(true);
    setMessage(null);

    try {
      const authUrl = await initiateOAuthFlow();

      const popup = window.open(
        authUrl,
        'Google Calendar OAuth',
        'width=600,height=700,left=200,top=100'
      );

      const handleMessage = async (event: MessageEvent) => {
        if (event.data.type === 'oauth-success') {
          window.removeEventListener('message', handleMessage);
          await loadSettings();
          setMessage({ type: 'success', text: 'Google Calendar connected successfully!' });
          popup?.close();
        }
      };

      window.addEventListener('message', handleMessage);

      const checkClosed = setInterval(() => {
        if (popup?.closed) {
          clearInterval(checkClosed);
          window.removeEventListener('message', handleMessage);
          setConnecting(false);
        }
      }, 500);
    } catch (error: any) {
      console.error('Error connecting calendar:', error);
      const errorMessage = error.message || 'Failed to connect Google Calendar';
      setMessage({ type: 'error', text: errorMessage });
      setConnecting(false);
    }
  };

  const handleDisconnectCalendar = async () => {
    if (!confirm('Are you sure you want to disconnect Google Calendar? This will disable sync.')) {
      return;
    }

    setMessage(null);

    try {
      const success = await disconnectGoogleCalendar();

      if (success) {
        await loadSettings();
        setMessage({ type: 'success', text: 'Google Calendar disconnected successfully' });
      } else {
        setMessage({ type: 'error', text: 'Failed to disconnect Google Calendar' });
      }
    } catch (error) {
      console.error('Error disconnecting calendar:', error);
      setMessage({ type: 'error', text: 'Failed to disconnect Google Calendar' });
    }
  };

  const handleSyncNow = async () => {
    setSyncing(true);
    setMessage(null);

    try {
      const result = await triggerManualSync();

      if (result.success) {
        await loadSettings();
        setMessage({ type: 'success', text: result.message });
      } else {
        setMessage({ type: 'error', text: result.message });
      }
    } catch (error) {
      console.error('Error syncing:', error);
      setMessage({ type: 'error', text: 'Failed to sync calendar' });
    } finally {
      setSyncing(false);
    }
  };

  return (
    <ProtectedRoute>
      <AdminLayout currentPage="calendar">
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Calendar Settings</h1>
            <p className="text-gray-600 mt-1">Configure Google Calendar integration and business hours</p>
          </div>

          {message && (
            <div className={`p-4 rounded-lg flex items-center gap-2 ${
              message.type === 'success' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'
            }`}>
              {message.type === 'success' ? <CheckCircle className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
              {message.text}
            </div>
          )}

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center gap-2 mb-6">
              <Calendar className="w-6 h-6 text-blue-600" />
              <h2 className="text-xl font-semibold">Google Calendar Integration</h2>
            </div>

            {loading ? (
              <div className="text-center py-8 text-gray-500">Loading settings...</div>
            ) : (
              <div className="space-y-6">
                {!settings?.google_access_token ? (
                  <>
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                      <div className="flex items-start gap-2">
                        <AlertCircle className="w-5 h-5 text-yellow-600 mt-0.5 flex-shrink-0" />
                        <div className="text-sm">
                          <h3 className="font-semibold text-yellow-900 mb-1">Setup Required</h3>
                          <p className="text-yellow-800 mb-2">
                            Before you can connect, you need to:
                          </p>
                          <ol className="list-decimal list-inside space-y-1 text-yellow-800">
                            <li>Set up Google OAuth credentials in Google Cloud Console</li>
                            <li>Configure environment variables in Supabase dashboard</li>
                            <li>Deploy the edge functions to Supabase</li>
                          </ol>
                          <p className="mt-3 text-yellow-800">
                            See <strong>GOOGLE_CALENDAR_SETUP.md</strong> in the project root for detailed instructions.
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
                      <div className="flex items-start gap-3">
                        <LinkIcon className="w-6 h-6 text-blue-600 mt-0.5" />
                        <div className="flex-1">
                          <h3 className="font-semibold text-blue-900 text-lg">Connect Google Calendar</h3>
                          <p className="text-sm text-blue-800 mt-2">
                            Link your Google Calendar to automatically sync appointments and prevent double-booking.
                            You'll be redirected to Google to authorize access.
                          </p>
                          <button
                            onClick={handleConnectCalendar}
                            disabled={connecting}
                            className="mt-4 flex items-center gap-2 px-6 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 font-medium"
                          >
                            <LinkIcon className="w-4 h-4" />
                            {connecting ? 'Connecting...' : 'Connect Google Calendar'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-3">
                        <CheckCircle className="w-6 h-6 text-green-600 mt-0.5" />
                        <div>
                          <h3 className="font-semibold text-green-900 text-lg">Google Calendar Connected</h3>
                          <p className="text-sm text-green-800 mt-1">
                            Calendar ID: <span className="font-mono">{settings.google_calendar_id}</span>
                          </p>
                          {settings.last_sync_at && (
                            <p className="text-sm text-green-700 mt-1">
                              Last synced: {new Date(settings.last_sync_at).toLocaleString()}
                            </p>
                          )}
                        </div>
                      </div>
                      <button
                        onClick={handleDisconnectCalendar}
                        className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm font-medium"
                      >
                        <Unlink className="w-4 h-4" />
                        Disconnect
                      </button>
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Google Calendar ID
                  </label>
                  <input
                    type="text"
                    value={formData.google_calendar_id}
                    onChange={(e) => setFormData({ ...formData, google_calendar_id: e.target.value })}
                    placeholder="your-calendar@gmail.com"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Find this in Google Calendar settings under "Integrate calendar"
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Timezone
                  </label>
                  <select
                    value={formData.timezone}
                    onChange={(e) => setFormData({ ...formData, timezone: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="Europe/Madrid">Europe/Madrid</option>
                    <option value="Europe/London">Europe/London</option>
                    <option value="America/New_York">America/New_York</option>
                    <option value="America/Los_Angeles">America/Los_Angeles</option>
                    <option value="Asia/Tokyo">Asia/Tokyo</option>
                  </select>
                </div>

                {settings?.google_access_token && (
                  <div>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={formData.sync_enabled}
                        onChange={(e) => setFormData({ ...formData, sync_enabled: e.target.checked })}
                        className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                      />
                      <span className="text-sm font-medium text-gray-700">Enable Automatic Calendar Sync</span>
                    </label>
                    <p className="text-xs text-gray-500 mt-1 ml-6">
                      When enabled, appointments will automatically sync with Google Calendar
                    </p>
                  </div>
                )}

                <div className="flex gap-2">
                  <button
                    onClick={handleSaveSettings}
                    disabled={saving || !settings?.google_access_token}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
                  >
                    <Save className="w-4 h-4" />
                    {saving ? 'Saving...' : 'Save Settings'}
                  </button>

                  {settings?.google_access_token && formData.sync_enabled && (
                    <button
                      onClick={handleSyncNow}
                      disabled={syncing}
                      className="flex items-center gap-2 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors disabled:opacity-50"
                    >
                      <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
                      {syncing ? 'Syncing...' : 'Sync Now'}
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center gap-2 mb-6">
              <Settings className="w-6 h-6 text-blue-600" />
              <h2 className="text-xl font-semibold">Business Hours</h2>
            </div>

            <div className="space-y-4">
              {daysOfWeek.map((day) => {
                const rule = availabilityRules.find(r => r.day_of_week === day.value);

                return (
                  <div key={day.value} className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg">
                    <div className="w-32">
                      <span className="font-medium text-gray-900">{day.label}</span>
                    </div>

                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={rule?.is_available || false}
                        onChange={(e) => {
                          if (rule) {
                            handleUpdateAvailability(rule.id, { is_available: e.target.checked });
                          }
                        }}
                        className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                      />
                      <span className="text-sm text-gray-700">Open</span>
                    </label>

                    {rule?.is_available && (
                      <>
                        <div className="flex items-center gap-2">
                          <label className="text-sm text-gray-600">From:</label>
                          <input
                            type="time"
                            value={rule.start_time}
                            onChange={(e) => handleUpdateAvailability(rule.id, { start_time: e.target.value })}
                            className="px-3 py-1 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          />
                        </div>

                        <div className="flex items-center gap-2">
                          <label className="text-sm text-gray-600">To:</label>
                          <input
                            type="time"
                            value={rule.end_time}
                            onChange={(e) => handleUpdateAvailability(rule.id, { end_time: e.target.value })}
                            className="px-3 py-1 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          />
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </AdminLayout>
    </ProtectedRoute>
  );
}
