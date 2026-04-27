import React from 'react'
import { Phone, MapPin } from 'lucide-react'

export default function Navbar() {
  return (
    <nav className="bg-white/95 backdrop-blur-sm shadow-sm fixed w-full top-0 z-50">
      <div className="container mx-auto px-6 py-4">
        <div className="flex justify-between items-center">
          <a href="#" className="flex items-center gap-2">
            <span className="text-3xl">🥪</span>
            <span className="font-heading text-xl font-bold text-accent-900">Torti-Sandwich</span>
          </a>
          
          <div className="hidden md:flex items-center gap-8">
            <a href="#menu" className="text-accent-700 hover:text-primary-500 font-medium transition-colors">Menú</a>
            <a href="#opiniones" className="text-accent-700 hover:text-primary-500 font-medium transition-colors">Opiniones</a>
            <a href="#contacto" className="text-accent-700 hover:text-primary-500 font-medium transition-colors">Contacto</a>
          </div>
          
          <div className="flex items-center gap-4">
            <a href="tel:+523314433867" className="flex items-center gap-2 text-primary-600 font-medium">
              <Phone className="w-5 h-5" />
              <span className="hidden sm:inline">33 1443 3867</span>
            </a>
          </div>
        </div>
      </div>
    </nav>
  )
}