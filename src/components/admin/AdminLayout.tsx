import { ReactNode, useState } from 'react';
import { useAdmin } from '../../contexts/AdminContext';
import {
  LayoutDashboard,
  MessageSquare,
  Calendar,
  FileText,
  Receipt,
  FolderOpen,
  LogOut,
  Menu,
  X,
  User,
  Clock,
  Settings
} from 'lucide-react';

interface AdminLayoutProps {
  children: ReactNode;
  currentPage: string;
}

const navigation = [
  { name: 'Dashboard', href: '/admin', icon: LayoutDashboard, page: 'dashboard' },
  { name: 'Contact Submissions', href: '/admin/contacts', icon: MessageSquare, page: 'contacts' },
  { name: 'Appointments', href: '/admin/appointments', icon: Calendar, page: 'appointments' },
  { name: 'Calendar View', href: '/admin/calendar', icon: Calendar, page: 'calendar-view' },
  { name: 'Treatments', href: '/admin/treatments', icon: Clock, page: 'treatments' },
  { name: 'Calendar Settings', href: '/admin/calendar-settings', icon: Settings, page: 'calendar-settings' },
  { name: 'Quotes', href: '/admin/quotes', icon: FileText, page: 'quotes' },
  { name: 'Invoices', href: '/admin/invoices', icon: Receipt, page: 'invoices' },
  { name: 'Files', href: '/admin/files', icon: FolderOpen, page: 'files' },
];

export default function AdminLayout({ children, currentPage }: AdminLayoutProps) {
  const { adminUser, signOut } = useAdmin();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleSignOut = async () => {
    try {
      await signOut();
      window.location.href = '/admin/login';
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className={`fixed inset-0 bg-gray-900 bg-opacity-50 z-20 lg:hidden ${sidebarOpen ? 'block' : 'hidden'}`} onClick={() => setSidebarOpen(false)}></div>

      <aside className={`fixed top-0 left-0 z-30 w-64 h-screen bg-white border-r border-gray-200 transform transition-transform duration-200 ease-in-out lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h1 className="text-xl font-bold text-blue-600">Dentimar Admin</h1>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden">
            <X className="w-6 h-6" />
          </button>
        </div>

        <nav className="p-4 space-y-1">
          {navigation.map((item) => {
            const Icon = item.icon;
            const isActive = currentPage === item.page;
            return (
              <a
                key={item.name}
                href={item.href}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                  isActive
                    ? 'bg-blue-50 text-blue-600 font-medium'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <Icon className="w-5 h-5" />
                {item.name}
              </a>
            );
          })}
        </nav>

        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-200 bg-white">
          <div className="flex items-center gap-3 mb-3">
            <div className="bg-blue-100 p-2 rounded-full">
              <User className="w-5 h-5 text-blue-600" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">{adminUser?.full_name}</p>
              <p className="text-xs text-gray-500 capitalize">{adminUser?.role.replace('_', ' ')}</p>
            </div>
          </div>
          <button
            onClick={handleSignOut}
            className="w-full flex items-center gap-2 px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
          >
            <LogOut className="w-5 h-5" />
            Sign Out
          </button>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
          <div className="flex items-center justify-between px-6 py-4">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden"
            >
              <Menu className="w-6 h-6" />
            </button>
            <h2 className="text-2xl font-bold text-gray-900">
              {navigation.find(item => item.page === currentPage)?.name || 'Dashboard'}
            </h2>
            <div className="w-6 lg:hidden"></div>
          </div>
        </header>

        <main className="p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
