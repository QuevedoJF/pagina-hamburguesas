import React, { useEffect } from 'react'
import Navbar from './components/layout/Navbar'
import Hero from './components/sections/Hero'
import MenuGrid from './components/sections/MenuGrid'
import BrandVision from './components/sections/BrandVision'
import Testimonials from './components/sections/Testimonials'
import Contact from './components/sections/Contact'
import CartDrawer from './components/cart/CartDrawer'
import AuthModal from './components/auth/AuthModal'
import Checkout from './pages/Checkout'
import MyOrders from './pages/MyOrders'
import Admin from './pages/Admin'
import { AuthProvider } from './context/AuthContext'
import { CartProvider, useCart } from './context/CartContext'
import { useRoute } from './lib/router'
import { ShoppingCart } from 'lucide-react'
import { formatMoney } from './lib/format'

function Home({ anchor }) {
  useEffect(() => {
    if (anchor) setTimeout(() => document.getElementById(anchor)?.scrollIntoView({ behavior: 'smooth' }), 50)
  }, [anchor])
  return (
    <>
      <Hero />
      <MenuGrid />
      <BrandVision />
      <Testimonials />
      <Contact />
    </>
  )
}

function Toast() {
  const { toast, open } = useCart()
  if (!toast || open) return null
  return (
    <div role="status" className="fixed bottom-24 sm:bottom-6 left-1/2 -translate-x-1/2 z-[70] bg-accent-900 text-white px-5 py-3 rounded-full shadow-xl text-sm font-medium whitespace-nowrap max-w-[92vw] truncate">
      ✓ {toast}
    </div>
  )
}

function FloatingCart({ path }) {
  const { count, subtotal, setOpen } = useCart()
  if (!count || path !== '/') return null
  return (
    <button
      onClick={() => setOpen(true)}
      className="sm:hidden fixed bottom-4 left-4 right-4 z-30 bg-primary-500 text-white font-bold py-4 rounded-full shadow-2xl flex items-center justify-center gap-3"
    >
      <ShoppingCart className="w-5 h-5" /> Ver carrito ({count}) · {formatMoney(subtotal)}
    </button>
  )
}

function Shell() {
  const { path, anchor } = useRoute()
  const { count } = useCart()
  const hasFloatingCart = count > 0 && path === '/'
  const page = path === '/checkout' ? <Checkout /> : path === '/pedidos' ? <MyOrders /> : path === '/admin' ? <Admin /> : <Home anchor={anchor} />
  return (
    <div className="min-h-screen">
      <Navbar />
      <main>{page}</main>
      <footer className={`bg-accent-900 text-white pt-8 ${hasFloatingCart ? 'pb-28 sm:pb-8' : 'pb-8'}`}>
        <div className="container mx-auto px-6 text-center">
          <div className="flex items-center justify-center gap-2 mb-4">
            <span className="text-2xl">🥪</span>
            <span className="font-heading text-xl font-bold">Torti-Sandwich</span>
          </div>
          <p className="text-accent-300 text-sm">
            © {new Date().getFullYear()} Torti-Sandwich. Las tortas más deliciosas y rellenitas de Villahermosa.
          </p>
        </div>
      </footer>
      <CartDrawer />
      <AuthModal />
      <Toast />
      <FloatingCart path={path} />
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <Shell />
      </CartProvider>
    </AuthProvider>
  )
}
