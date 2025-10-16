import { Phone, MapPin, Clock, Mail, MessageCircle, Shield } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-gray-900 text-gray-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid md:grid-cols-3 gap-8 mb-8">
          <div>
            <h3 className="text-white text-lg font-bold mb-4">Dentimar Dental Clinic</h3>
            <p className="text-sm leading-relaxed">
              Providing exceptional dental care in Puerto de Mazarrón with modern treatments and personalized service.
            </p>
          </div>

          <div>
            <h3 className="text-white text-lg font-bold mb-4">Contact Info</h3>
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-cyan-400 flex-shrink-0 mt-0.5" />
                <p className="text-sm">C. Sierra de Cazorla, 33, PUERTA 7<br />30860 Puerto de Mazarrón, Murcia</p>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="w-5 h-5 text-cyan-400 flex-shrink-0" />
                <a href="tel:+34635803253" className="text-sm hover:text-cyan-400 transition-colors">
                  635 80 32 53
                </a>
              </div>
              <div className="flex items-center gap-3">
                <MessageCircle className="w-5 h-5 text-cyan-400 flex-shrink-0" />
                <a href="https://wa.me/34635803253" target="_blank" rel="noopener noreferrer" className="text-sm hover:text-cyan-400 transition-colors">
                  WhatsApp Us
                </a>
              </div>
              <div className="flex items-center gap-3">
                <Mail className="w-5 h-5 text-cyan-400 flex-shrink-0" />
                <a href="https://www.dentimar-clinicadental.com" target="_blank" rel="noopener noreferrer" className="text-sm hover:text-cyan-400 transition-colors">
                  Visit Our Website
                </a>
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-white text-lg font-bold mb-4">Opening Hours</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span>Monday - Thursday</span>
                <span className="text-cyan-400">10am-2pm, 4-8pm</span>
              </div>
              <div className="flex justify-between">
                <span>Friday</span>
                <span className="text-cyan-400">10am-2pm, 4-8pm</span>
              </div>
              <div className="flex justify-between">
                <span>Saturday - Sunday</span>
                <span className="text-gray-500">Closed</span>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-gray-800 pt-8">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-sm">
            <p>&copy; {new Date().getFullYear()} Dentimar Dental Clinic. All rights reserved.</p>
            <a
              href="/admin/login"
              className="flex items-center gap-2 text-gray-400 hover:text-cyan-400 transition-colors"
            >
              <Shield className="w-4 h-4" />
              Admin
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
