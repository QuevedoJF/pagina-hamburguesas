import React from 'react'
import { Award, Users, Utensils, Heart } from 'lucide-react'

const values = [
  {
    icon: Award,
    title: "Calidad Premium",
    description: "Ingredientes frescos y de la mejor calidad en cada preparación"
  },
  {
    icon: Utensils,
    title: "Porciones Generosas",
    description: "Rellenas abundantemente para satisfacer cualquier hambre"
  },
  {
    icon: Users,
    title: "Servicio Excepcional",
    description: "Atención cálida y profesional que te hará sentir en casa"
  },
  {
    icon: Heart,
    title: "Buen Ambiente",
    description: "Un espacio cómodo y agradable para disfrutar"
  }
]

export default function BrandVision() {
  return (
    <section className="py-24 bg-gradient-to-br from-accent-900 via-accent-800 to-warm-800 text-white relative overflow-hidden">
      <div className="absolute inset-0 opacity-20">
        <div className="absolute top-0 left-0 w-full h-full bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC40Ij48Y2lyY2xlIGN4PSIzMCIgY3k9IjMwIiByPSIyIi8+PC9nPjwvZz48L3N2Zz4=')]" />
      </div>
      
      <div className="container mx-auto px-6 relative z-10">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="font-heading text-4xl md:text-5xl font-bold mb-6">
            Nuestra Filosofía
          </h2>
          <p className="text-xl md:text-2xl text-accent-100 mb-12 leading-relaxed">
            En <span className="text-primary-400 font-bold">Torti-Sandwich</span> tenemos un compromiso total 
            con ofrecerte comida de excelente calidad, porciones muy generosas que satisfacen cualquier hambre, 
            un servicio al cliente impecable y un buen ambiente para todos nuestros visitantes.
          </p>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {values.map((value, index) => (
              <div 
                key={index}
                className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 hover:bg-white/20 transition-colors duration-300"
              >
                <value.icon className="w-10 h-10 text-primary-400 mx-auto mb-4" />
                <h3 className="font-bold text-lg mb-2">{value.title}</h3>
                <p className="text-accent-200 text-sm">{value.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}