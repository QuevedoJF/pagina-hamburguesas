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
import { navigate, useRoute } from './lib/router'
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

function NotFound() {
  return (
    <section className="pt-32 pb-24 container mx-auto px-6 max-w-lg text-center" data-testid="not-found">
      <span className="text-6xl block mb-4" aria-hidden="true">🥪</span>
      <p className="text-sm font-bold uppercase tracking-widest text-primary-600 mb-2">Error 404</p>
      <h1 className="font-heading text-3xl md:text-4xl font-bold text-accent-900 mb-3">Página no encontrada</h1>
      <p className="text-accent-600 mb-8">La dirección que buscas no existe o fue movida.</p>
      <button onClick={() => navigate('/')} className="btn-primary !py-3">
        Volver al menú
      </button>
    </section>
  )
}

function Shell() {
  const { path, anchor } = useRoute()
  const { count } = useCart()
  const hasFloatingCart = count > 0 && path === '/'
  const page =
    path === '/' ? (
      <Home anchor={anchor} />
    ) : path === '/checkout' ? (
      <Checkout />
    ) : path === '/pedidos' ? (
      <MyOrders />
    ) : path === '/admin' ? (
      <Admin />
    ) : (
      <NotFound />
    )
  return (
    <div className="min-h-screen">
      <a
        href="#contenido-principal"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[80] focus:bg-accent-900 focus:text-white focus:px-4 focus:py-2 focus:rounded-full focus:shadow-lg"
      >
        Saltar al contenido principal
      </a>
      <Navbar />
      <main id="contenido-principal">{page}</main>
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
