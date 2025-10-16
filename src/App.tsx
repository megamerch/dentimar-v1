import { AdminProvider } from './contexts/AdminContext';
import Header from './components/Header';
import Hero from './components/Hero';
import About from './components/About';
import Services from './components/Services';
import ContactForm from './components/ContactForm';
import Footer from './components/Footer';
import AdminLogin from './pages/AdminLogin';
import DashboardPage from './pages/admin/DashboardPage';
import ContactsPage from './pages/admin/ContactsPage';
import AppointmentsPage from './pages/admin/AppointmentsPage';
import CalendarPage from './pages/admin/CalendarPage';
import TreatmentsPage from './pages/admin/TreatmentsPage';
import CalendarSettingsPage from './pages/admin/CalendarSettingsPage';
import QuotesPage from './pages/admin/QuotesPage';
import InvoicesPage from './pages/admin/InvoicesPage';
import FilesPage from './pages/admin/FilesPage';

function App() {
  const path = window.location.pathname;

  if (path.startsWith('/admin')) {
    return (
      <AdminProvider>
        {path === '/admin/login' && <AdminLogin />}
        {path === '/admin' && <DashboardPage />}
        {path === '/admin/contacts' && <ContactsPage />}
        {path === '/admin/appointments' && <AppointmentsPage />}
        {path === '/admin/calendar' && <CalendarPage />}
        {path === '/admin/treatments' && <TreatmentsPage />}
        {path === '/admin/calendar-settings' && <CalendarSettingsPage />}
        {path === '/admin/quotes' && <QuotesPage />}
        {path === '/admin/invoices' && <InvoicesPage />}
        {path === '/admin/files' && <FilesPage />}
      </AdminProvider>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      <Header />
      <Hero />
      <About />
      <Services />
      <ContactForm />
      <Footer />
    </div>
  );
}

export default App;
