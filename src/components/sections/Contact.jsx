import React from 'react'
import { MapPin, Phone, Clock, Truck, ShoppingBag, PartyPopper } from 'lucide-react'

export default function Contact() {
  return (
    <section id="contacto" className="py-24 bg-white">
      <div className="container mx-auto px-6">
        <div className="text-center mb-16">
          <h2 className="section-title">Visítanos en Villahermosa</h2>
          <p className="text-accent-600 text-lg">
            Estamos ubicados en el corazón de Nueva Villa de los Trabajadores
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 max-w-6xl mx-auto">
          <div className="space-y-8">
            <div className="bg-gradient-to-br from-primary-50 to-accent-50 rounded-2xl p-8">
              <div className="flex items-start gap-4 mb-6">
                <div className="bg-primary-500 p-3 rounded-xl">
                  <MapPin className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="font-heading text-xl font-bold text-accent-900 mb-2">Dirección</h3>
                  <p className="text-accent-700">C. del Báltico 111, Nueva Villa de los Trabajadores, 86108 Villahermosa, Tabasco</p>
                </div>
              </div>

              <div className="flex items-start gap-4 mb-6">
                <div className="bg-primary-500 p-3 rounded-xl">
                  <Phone className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="font-heading text-xl font-bold text-accent-900 mb-2">Teléfono</h3>
                  <a href="tel:+523314433867" className="text-primary-600 text-lg font-medium hover:text-primary-700">
                    33 1443 3867
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="bg-primary-500 p-3 rounded-xl">
                  <Clock className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="font-heading text-xl font-bold text-accent-900 mb-2">Horario</h3>
                  <p className="text-accent-700">De 8:00 a.m. a 2:00 a.m.</p>
                  <div className="inline-flex items-center gap-2 bg-warm-500 text-white px-4 py-2 rounded-full mt-3">
                    <PartyPopper className="w-4 h-4" />
                    <span className="font-bold text-sm">¡Abierto hasta tarde!</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex gap-6 justify-center flex-wrap">
              <div className="flex items-center gap-3 bg-accent-100 px-6 py-4 rounded-xl">
                <ShoppingBag className="w-8 h-8 text-accent-600" />
                <span className="font-medium text-accent-800">Para llevar</span>
              </div>
              <div className="flex items-center gap-3 bg-primary-100 px-6 py-4 rounded-xl">
                <Truck className="w-8 h-8 text-primary-600" />
                <span className="font-medium text-primary-800">Entrega a domicilio</span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl overflow-hidden shadow-xl h-[400px] lg:h-auto">
            <iframe 
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3794.8852!2d-92.9668!3d17.9891!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x85edd78e0b0b0b0b%3A0x0!2sC.%20del%20B%C3%A1ltico%20111%2C%20Nueva%20Villa%20de%20los%20Trabajadores%2C%2086108%20Villahermosa%2C%20Tab.!5e0!3m2!1ses!2smx!4v1234567890"
              width="100%" 
              height="100%" 
              style={{ border: 0 }} 
              allowFullScreen="" 
              loading="lazy" 
              referrerPolicy="no-referrer-when-downgrade"
              title="Ubicación Torti-Sandwich"
            />
          </div>
        </div>
      </div>
    </section>
  )
}