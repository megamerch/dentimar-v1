import { Smile, Shield, Sparkles, Stethoscope, Heart, Zap } from 'lucide-react';

const services = [
  {
    icon: Smile,
    title: 'General Dentistry',
    description: 'Comprehensive oral health care including cleanings, exams, and preventive treatments.'
  },
  {
    icon: Sparkles,
    title: 'Cosmetic Dentistry',
    description: 'Enhance your smile with whitening, veneers, and aesthetic treatments.'
  },
  {
    icon: Shield,
    title: 'Dental Implants',
    description: 'Permanent solutions for missing teeth with natural-looking results.'
  },
  {
    icon: Heart,
    title: 'Pediatric Care',
    description: 'Gentle, specialized dental care for children in a comfortable environment.'
  },
  {
    icon: Stethoscope,
    title: 'Orthodontics',
    description: 'Straighten teeth and correct bite issues with modern orthodontic solutions.'
  },
  {
    icon: Zap,
    title: 'Emergency Care',
    description: 'Prompt treatment for dental emergencies and urgent oral health issues.'
  }
];

export default function Services() {
  return (
    <section id="services" className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
            Our Services
          </h2>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Comprehensive dental care tailored to your needs
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {services.map((service, index) => {
            const Icon = service.icon;
            return (
              <div
                key={index}
                className="bg-gradient-to-br from-cyan-50 to-blue-50 rounded-xl p-8 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1"
              >
                <div className="bg-navy-700 rounded-lg w-14 h-14 flex items-center justify-center mb-6">
                  <Icon className="w-7 h-7 text-white" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-3">
                  {service.title}
                </h3>
                <p className="text-gray-600 leading-relaxed">
                  {service.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
