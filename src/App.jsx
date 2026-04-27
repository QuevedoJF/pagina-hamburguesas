import React from 'react'
import Navbar from './components/layout/Navbar'
import Hero from './components/sections/Hero'
import MenuGrid from './components/sections/MenuGrid'
import BrandVision from './components/sections/BrandVision'
import Testimonials from './components/sections/Testimonials'
import Contact from './components/sections/Contact'

export default function App() {
  return (
    <div className="min-h-screen">
      <Navbar />
      <main>
        <Hero />
        <MenuGrid />
        <BrandVision />
        <Testimonials />
        <Contact />
      </main>
      <footer className="bg-accent-900 text-white py-8">
        <div className="container mx-auto px-6 text-center">
          <div className="flex items-center justify-center gap-2 mb-4">
            <span className="text-2xl">🥪</span>
            <span className="font-heading text-xl font-bold">Torti-Sandwich</span>
          </div>
          <p className="text-accent-300 text-sm">
            © 2026 Torti-Sandwich. Las tortas más deliciosas y rellenitas de Villahermosa.
          </p>
        </div>
      </footer>
    </div>
  )
}