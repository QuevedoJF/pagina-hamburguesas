import React from 'react'
import { Sparkles, Heart } from 'lucide-react'
import ProductCard from '../ui/ProductCard'

const products = [
  {
    id: 1,
    image: "https://images.unsplash.com/photo-1606755962773-d324e0a13086?w=400&h=300&fit=crop&q=80",
    title: "Torta de Pollo Empanizado",
    description: "Crujiente por fuera, jugosa por dentro. Un clásico que enamora.",
    badge: "Bien cargadas",
    badgeColor: "bg-primary-500"
  },
  {
    id: 2,
    image: "https://images.unsplash.com/photo-1530469912745-a215c6b256ea?w=400&h=300&fit=crop&q=80",
    title: "Especial Torti Sandwich",
    description: "Nuestra especialidad de la casa. Ingredientes premium.",
    badge: "Bien cargadas",
    badgeColor: "bg-primary-500"
  },
  {
    id: 3,
    image: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400&h=300&fit=crop&q=80",
    title: "Hamburguesa Clásica",
    description: "Carne jugosa, queso derretido y los mejores toppings.",
    badge: "Las favoritas del menú",
    badgeColor: "bg-warm-500"
  },
  {
    id: 4,
    image: "https://images.unsplash.com/photo-1630384060421-cb20d0e0649d?w=400&h=300&fit=crop&q=80",
    title: "Hamburguesa Especial",
    description: "Doble carne, doble sabor. Para los más hambrientos.",
    badge: "Las favoritas del menú",
    badgeColor: "bg-warm-500"
  },
  {
    id: 5,
    image: "https://images.unsplash.com/photo-1630384060421-cb20d0e0649d?w=400&h=300&fit=crop&q=80",
    title: "Papas Fritas",
    description: "Doradas, crujientes y perfectamente sazonadas.",
    badge: null,
    badgeColor: ""
  }
]

export default function MenuGrid() {
  return (
    <section id="menu" className="py-24 bg-white">
      <div className="container mx-auto px-6">
        <div className="text-center mb-16">
          <h2 className="section-title">Nuestro Menú Destacado</h2>
          <p className="text-accent-600 text-lg max-w-2xl mx-auto">
            Descubre nuestras especialidades preparadas con ingredientes frescos y de la mejor calidad
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-12">
          {products.map((product) => (
            <ProductCard
              key={product.id}
              image={product.image}
              title={product.title}
              description={product.description}
              badge={product.badge}
              badgeColor={product.badgeColor}
            />
          ))}
        </div>

        <div className="bg-gradient-to-r from-accent-100 via-accent-50 to-accent-100 rounded-2xl p-8 text-center">
          <div className="flex items-center justify-center gap-2 mb-2">
            <Sparkles className="w-6 h-6 text-accent-500" />
            <Heart className="w-6 h-6 text-warm-500" />
            <Sparkles className="w-6 h-6 text-accent-500" />
          </div>
          <p className="text-2xl md:text-3xl font-heading font-bold text-accent-900">
            Ticket promedio: <span className="text-primary-600">$100 - $200 MXN</span> por persona
          </p>
          <p className="text-accent-600 mt-2">Calidad, cantidad y el mejor sabor</p>
        </div>
      </div>
    </section>
  )
}