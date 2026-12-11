import React from 'react'
import { Star, Truck, ShoppingBag } from 'lucide-react'
import Button from '../ui/Button'
import { useCart } from '../../context/CartContext'

export default function Hero() {
  const { setPreferredMode } = useCart()
  const startOrder = (mode) => {
    setPreferredMode(mode)
    document.getElementById('menu')?.scrollIntoView({ behavior: 'smooth' })
  }
  return (
    <section className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-accent-100 relative overflow-hidden">
      <div className="absolute inset-0 opacity-10">
        <div className="absolute top-20 left-10 w-72 h-72 bg-primary-400 rounded-full blur-3xl" />
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-accent-400 rounded-full blur-3xl" />
      </div>
      
      <div className="container mx-auto px-6 pt-24 pb-16 relative z-10">

        <div className="flex flex-col lg:flex-row items-center gap-12 pt-12">
          <div className="flex-1 text-center lg:text-left">
            <h1 className="font-heading text-5xl md:text-7xl font-bold text-accent-900 mb-6 leading-tight">
              Torti-<span className="text-primary-500">Sandwich</span>
            </h1>
            
            <p className="text-xl md:text-2xl text-accent-700 mb-8 max-w-xl mx-auto lg:mx-0">
              Las tortas más deliciosas, súper rellenitas y al mejor precio.
            </p>

            <div className="inline-flex flex-wrap items-center justify-center gap-2 bg-white px-4 sm:px-6 py-2.5 sm:py-3 rounded-full shadow-lg mb-8 sm:mb-10 max-w-full">
              <span className="text-xl sm:text-2xl font-bold text-accent-900">5.0</span>
              <div className="flex gap-0.5">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-4 h-4 sm:w-5 sm:h-5 fill-accent-400 text-accent-400" />
                ))}
              </div>
              <span className="text-sm sm:text-base text-accent-600 font-medium whitespace-nowrap">Calificación perfecta</span>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
              <Button variant="primary" className="flex items-center justify-center gap-2" onClick={() => startOrder('domicilio')}>
                <Truck className="w-5 h-5" />
                Pedir en línea / A domicilio
              </Button>
              <Button variant="secondary" className="flex items-center justify-center gap-2" onClick={() => startOrder('recoger')}>
                <ShoppingBag className="w-5 h-5" />
                Para llevar
              </Button>
            </div>
          </div>

          <div className="flex-1 relative w-full">
            <div className="relative max-w-lg mx-auto">
              <img 
                src="https://images.unsplash.com/photo-1619096252214-ef06c45683e3?w=600&h=600&fit=crop&q=80" 
                alt="Torta especial Torti-Sandwich"
                className="w-full rounded-3xl shadow-2xl"
              />
              <div className="absolute bottom-3 right-3 sm:-bottom-5 sm:-right-4 lg:-bottom-6 lg:-right-6 bg-primary-500 text-white px-4 py-3 sm:px-6 sm:py-4 rounded-2xl shadow-lg">
                <p className="font-bold text-base sm:text-lg">¡Bien cargadas!</p>
                <p className="text-xs sm:text-sm opacity-90">Calidad y cantidad</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}