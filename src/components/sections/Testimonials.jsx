import React from 'react'
import TestimonialCard from '../ui/TestimonialCard'
import { MapPin } from 'lucide-react'

const testimonials = [
  {
    id: 1,
    name: "Píndaro Prats Osorio",
    text: "La verdad que son unas tortas muy sabrosas, bien servidas y a buen precio... Me gustan las de pollo empanizado y el especial Torti Sandwich. Están bien cargadas.",
    rating: 5
  },
  {
    id: 2,
    name: "Adriana Cortés López",
    text: "¡Excelente atención y servicio! Las tortas son deliciosas y súper rellenitas.",
    rating: 5
  },
  {
    id: 3,
    name: "Carlos Corzo",
    text: "Excelente comida, buen servicio y buen ambiente.",
    rating: 5
  }
]

export default function Testimonials() {
  return (
    <section id="opiniones" className="scroll-mt-16 py-24 bg-primary-50">
      <div className="container mx-auto px-6">
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 bg-white px-4 py-2 rounded-full shadow-md mb-6">
            <MapPin className="w-5 h-5 text-primary-500" />
            <span className="text-accent-700 font-medium">Reseñas de Google Maps</span>
          </div>
          <h2 className="section-title">Lo que dicen nuestros clientes</h2>
          <p className="text-accent-600 text-lg max-w-2xl mx-auto">
            La satisfacción de nuestros clientes es nuestra mejor carta de presentación
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {testimonials.map((testimonial) => (
            <TestimonialCard
              key={testimonial.id}
              name={testimonial.name}
              text={testimonial.text}
              rating={testimonial.rating}
            />
          ))}
        </div>
      </div>
    </section>
  )
}