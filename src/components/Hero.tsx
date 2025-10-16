import { Phone, Clock, MapPin, MessageCircle } from 'lucide-react';

export default function Hero() {
  return (
    <div className="relative bg-gradient-to-br from-cyan-50 to-blue-50 overflow-hidden pt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <h1 className="text-5xl md:text-6xl font-bold text-gray-900 mb-6 leading-tight">
              Your Smile,<br />
              <span className="text-navy-700">Our Priority</span>
            </h1>
            <p className="text-xl text-gray-600 mb-8 leading-relaxed">
              Experience exceptional dental care in Puerto de Mazarrón. Modern treatments, personalized care, and a commitment to your oral health.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <a
                href="#contact"
                className="inline-flex items-center justify-center px-8 py-4 bg-navy-700 text-white rounded-lg font-semibold hover:bg-navy-800 transition-all transform hover:scale-105 shadow-lg"
              >
                Book Appointment
              </a>
              <a
                href="https://wa.me/34635803253"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center px-8 py-4 bg-[#25D366] text-white rounded-lg font-semibold hover:bg-[#20BA5A] transition-all transform hover:scale-105 shadow-lg"
              >
                <MessageCircle className="w-5 h-5 mr-2" />
                WhatsApp
              </a>
            </div>
          </div>

          <div className="relative">
            <div className="bg-white rounded-2xl shadow-2xl p-8 space-y-6">
              <div className="flex items-start space-x-4">
                <div className="bg-cyan-100 rounded-lg p-3">
                  <MapPin className="w-6 h-6 text-navy-700" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 mb-1">Location</h3>
                  <p className="text-gray-600 text-sm">C. Sierra de Cazorla, 33, PUERTA 7<br />30860 Puerto de Mazarrón, Murcia</p>
                </div>
              </div>

              <div className="flex items-start space-x-4">
                <div className="bg-cyan-100 rounded-lg p-3">
                  <MessageCircle className="w-6 h-6 text-navy-700" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 mb-1">WhatsApp</h3>
                  <a
                    href="https://wa.me/34635803253"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-gray-600 text-sm hover:text-navy-700 transition-colors"
                  >
                    635 80 32 53
                  </a>
                </div>
              </div>

              <div className="flex items-start space-x-4">
                <div className="bg-cyan-100 rounded-lg p-3">
                  <Clock className="w-6 h-6 text-navy-700" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 mb-1">Hours</h3>
                  <div className="text-sm text-gray-600 space-y-1">
                    <p>Mon-Thu: 10am–2pm, 4–8pm</p>
                    <p>Friday: 10am–2pm, 4–8pm</p>
                    <p>Sat-Sun: Closed</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
