import React from 'react'
import { Sparkles, Heart } from 'lucide-react'
import ProductCard from '../ui/ProductCard'
import { useCart } from '../../context/CartContext'

export default function MenuGrid() {
  const { catalog } = useCart()
  const categories = [...new Set(catalog.map((p) => p.category))]

  return (
    <section id="menu" className="py-24 bg-white scroll-mt-16">
      <div className="container mx-auto px-6">
        <div className="text-center mb-12">
          <h2 className="section-title">Nuestro Menú</h2>
          <p className="text-accent-600 text-lg max-w-2xl mx-auto">
            Arma tu pedido: agrega tus favoritos al carrito y te lo llevamos o lo recoges en tienda.
          </p>
        </div>

        {categories.map((cat) => (
          <div key={cat} className="mb-12">
            <h3 className="font-heading text-2xl font-bold text-accent-800 mb-6 border-b-2 border-primary-200 pb-2">{cat}</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {catalog
                .filter((p) => p.category === cat)
                .map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
            </div>
          </div>
        ))}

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
