import { Award, Users, Heart, Clock } from 'lucide-react';

const features = [
  {
    icon: Award,
    title: 'Expert Care',
    description: 'Experienced dental professionals dedicated to excellence'
  },
  {
    icon: Users,
    title: 'Patient-Focused',
    description: 'Personalized treatment plans for every patient'
  },
  {
    icon: Heart,
    title: 'Comfort First',
    description: 'Modern facilities designed for your comfort'
  },
  {
    icon: Clock,
    title: 'Flexible Hours',
    description: 'Convenient scheduling to fit your lifestyle'
  }
];

export default function About() {
  return (
    <section id="about" className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
              About <span className="text-navy-700">Dentimar</span>
            </h2>
            <p className="text-lg text-gray-600 mb-6 leading-relaxed">
              Welcome to Dentimar Dental Clinic, your trusted partner for comprehensive dental care in Puerto de Mazarrón. We combine cutting-edge technology with compassionate care to provide exceptional dental services for the entire family.
            </p>
            <p className="text-lg text-gray-600 mb-8 leading-relaxed">
              Our experienced team is committed to creating beautiful, healthy smiles while ensuring your comfort throughout every visit. From routine check-ups to advanced treatments, we're here to help you achieve optimal oral health.
            </p>
            <div className="grid sm:grid-cols-2 gap-4">
              {features.map((feature, index) => {
                const Icon = feature.icon;
                return (
                  <div key={index} className="flex items-start space-x-3">
                    <div className="bg-cyan-50 rounded-lg p-2 flex-shrink-0">
                      <Icon className="w-5 h-5 text-navy-700" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900 mb-1">{feature.title}</h3>
                      <p className="text-sm text-gray-600">{feature.description}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="relative">
            <div className="bg-gradient-to-br from-navy-700 to-cyan-600 rounded-2xl p-8 text-white">
              <h3 className="text-3xl font-bold mb-6">Why Choose Us?</h3>
              <ul className="space-y-4">
                <li className="flex items-start">
                  <span className="bg-cyan-400 rounded-full w-2 h-2 mt-2 mr-3 flex-shrink-0"></span>
                  <span className="text-cyan-50">State-of-the-art dental technology and equipment</span>
                </li>
                <li className="flex items-start">
                  <span className="bg-cyan-400 rounded-full w-2 h-2 mt-2 mr-3 flex-shrink-0"></span>
                  <span className="text-cyan-50">Highly qualified and experienced dental professionals</span>
                </li>
                <li className="flex items-start">
                  <span className="bg-cyan-400 rounded-full w-2 h-2 mt-2 mr-3 flex-shrink-0"></span>
                  <span className="text-cyan-50">Comprehensive range of dental services</span>
                </li>
                <li className="flex items-start">
                  <span className="bg-cyan-400 rounded-full w-2 h-2 mt-2 mr-3 flex-shrink-0"></span>
                  <span className="text-cyan-50">Comfortable and welcoming environment</span>
                </li>
                <li className="flex items-start">
                  <span className="bg-cyan-400 rounded-full w-2 h-2 mt-2 mr-3 flex-shrink-0"></span>
                  <span className="text-cyan-50">Flexible appointment scheduling</span>
                </li>
                <li className="flex items-start">
                  <span className="bg-cyan-400 rounded-full w-2 h-2 mt-2 mr-3 flex-shrink-0"></span>
                  <span className="text-cyan-50">Conveniently located in Puerto de Mazarrón</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
