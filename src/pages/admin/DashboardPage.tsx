import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import AdminLayout from '../../components/admin/AdminLayout';
import ProtectedRoute from '../../components/admin/ProtectedRoute';
import CalendarView from '../../components/admin/CalendarView';
import { MessageSquare, Calendar, FileText, Receipt, TrendingUp, Clock } from 'lucide-react';

interface Stats {
  contacts: number;
  appointments: number;
  quotes: number;
  invoices: number;
  pendingAppointments: number;
  draftQuotes: number;
  unpaidInvoices: number;
  recentContacts: any[];
  recentAppointments: any[];
}

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats>({
    contacts: 0,
    appointments: 0,
    quotes: 0,
    invoices: 0,
    pendingAppointments: 0,
    draftQuotes: 0,
    unpaidInvoices: 0,
    recentContacts: [],
    recentAppointments: []
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const [
        contactsResult,
        appointmentsResult,
        quotesResult,
        invoicesResult,
        pendingAppointmentsResult,
        draftQuotesResult,
        unpaidInvoicesResult,
        recentContactsResult,
        recentAppointmentsResult
      ] = await Promise.all([
        supabase.from('contact_submissions').select('id', { count: 'exact', head: true }),
        supabase.from('appointment_requests').select('id', { count: 'exact', head: true }),
        supabase.from('quotes').select('id', { count: 'exact', head: true }),
        supabase.from('invoices').select('id', { count: 'exact', head: true }),
        supabase.from('appointment_requests').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
        supabase.from('quotes').select('id', { count: 'exact', head: true }).eq('status', 'draft'),
        supabase.from('invoices').select('id', { count: 'exact', head: true }).in('status', ['draft', 'sent', 'overdue']),
        supabase.from('contact_submissions').select('*').order('created_at', { ascending: false }).limit(5),
        supabase.from('appointment_requests').select('*').order('created_at', { ascending: false }).limit(5)
      ]);

      setStats({
        contacts: contactsResult.count || 0,
        appointments: appointmentsResult.count || 0,
        quotes: quotesResult.count || 0,
        invoices: invoicesResult.count || 0,
        pendingAppointments: pendingAppointmentsResult.count || 0,
        draftQuotes: draftQuotesResult.count || 0,
        unpaidInvoices: unpaidInvoicesResult.count || 0,
        recentContacts: recentContactsResult.data || [],
        recentAppointments: recentAppointmentsResult.data || []
      });
    } catch (error) {
      console.error('Error loading stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    {
      title: 'Total Contacts',
      value: stats.contacts,
      icon: MessageSquare,
      color: 'bg-blue-500',
      link: '/admin/contacts'
    },
    {
      title: 'Appointments',
      value: stats.appointments,
      icon: Calendar,
      color: 'bg-green-500',
      link: '/admin/appointments',
      badge: stats.pendingAppointments > 0 ? `${stats.pendingAppointments} pending` : null
    },
    {
      title: 'Quotes',
      value: stats.quotes,
      icon: FileText,
      color: 'bg-yellow-500',
      link: '/admin/quotes',
      badge: stats.draftQuotes > 0 ? `${stats.draftQuotes} drafts` : null
    },
    {
      title: 'Invoices',
      value: stats.invoices,
      icon: Receipt,
      color: 'bg-purple-500',
      link: '/admin/invoices',
      badge: stats.unpaidInvoices > 0 ? `${stats.unpaidInvoices} unpaid` : null
    }
  ];

  if (loading) {
    return (
      <ProtectedRoute>
        <AdminLayout currentPage="dashboard">
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-gray-600">Loading dashboard...</p>
            </div>
          </div>
        </AdminLayout>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <AdminLayout currentPage="dashboard">
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {statCards.map((card) => {
              const Icon = card.icon;
              return (
                <a
                  key={card.title}
                  href={card.link}
                  className="bg-white rounded-lg shadow p-6 hover:shadow-lg transition-shadow"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className={`${card.color} p-3 rounded-lg`}>
                      <Icon className="w-6 h-6 text-white" />
                    </div>
                    {card.badge && (
                      <span className="text-xs px-2 py-1 bg-red-100 text-red-700 rounded-full font-medium">
                        {card.badge}
                      </span>
                    )}
                  </div>
                  <h3 className="text-gray-600 text-sm font-medium mb-1">{card.title}</h3>
                  <p className="text-3xl font-bold text-gray-900">{card.value}</p>
                </a>
              );
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-lg shadow">
              <div className="p-6 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-gray-900">Recent Contacts</h3>
                  <a href="/admin/contacts" className="text-sm text-blue-600 hover:text-blue-700">
                    View all
                  </a>
                </div>
              </div>
              <div className="divide-y divide-gray-200">
                {stats.recentContacts.length === 0 ? (
                  <div className="p-8 text-center text-gray-500">
                    <MessageSquare className="w-12 h-12 text-gray-300 mx-auto mb-2" />
                    <p>No contacts yet</p>
                  </div>
                ) : (
                  stats.recentContacts.map((contact) => (
                    <a
                      key={contact.id}
                      href="/admin/contacts"
                      className="p-4 hover:bg-gray-50 transition-colors block"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="font-medium text-gray-900">{contact.name}</p>
                          <p className="text-sm text-gray-600 mt-1 line-clamp-1">{contact.message}</p>
                        </div>
                        <div className="flex items-center gap-1 text-xs text-gray-500">
                          <Clock className="w-3 h-3" />
                          {new Date(contact.created_at).toLocaleDateString()}
                        </div>
                      </div>
                    </a>
                  ))
                )}
              </div>
            </div>

            <div className="bg-white rounded-lg shadow">
              <div className="p-6 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-gray-900">Recent Appointments</h3>
                  <a href="/admin/appointments" className="text-sm text-blue-600 hover:text-blue-700">
                    View all
                  </a>
                </div>
              </div>
              <div className="divide-y divide-gray-200">
                {stats.recentAppointments.length === 0 ? (
                  <div className="p-8 text-center text-gray-500">
                    <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-2" />
                    <p>No appointments yet</p>
                  </div>
                ) : (
                  stats.recentAppointments.map((appointment) => (
                    <a
                      key={appointment.id}
                      href="/admin/appointments"
                      className="p-4 hover:bg-gray-50 transition-colors block"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="font-medium text-gray-900">{appointment.patient_name}</p>
                          <p className="text-sm text-gray-600 mt-1">{appointment.service_type}</p>
                          <div className="flex items-center gap-2 mt-2">
                            <span className={`text-xs px-2 py-1 rounded-full ${
                              appointment.status === 'confirmed' ? 'bg-green-100 text-green-800' :
                              appointment.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                              'bg-red-100 text-red-800'
                            }`}>
                              {appointment.status}
                            </span>
                          </div>
                        </div>
                        <div className="text-xs text-gray-500">
                          {new Date(appointment.appointment_date).toLocaleDateString()}
                        </div>
                      </div>
                    </a>
                  ))
                )}
              </div>
            </div>
          </div>

          <CalendarView />

          <div className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg shadow p-6 text-white">
            <div className="flex items-center gap-4">
              <div className="bg-white bg-opacity-20 p-3 rounded-lg">
                <TrendingUp className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-xl font-bold mb-1">Welcome to Dentimar Admin</h3>
                <p className="text-blue-100">
                  Manage your dental practice efficiently with our comprehensive admin tools
                </p>
              </div>
            </div>
          </div>
        </div>
      </AdminLayout>
    </ProtectedRoute>
  );
}
