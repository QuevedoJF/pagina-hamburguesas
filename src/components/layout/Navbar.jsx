import React, { useEffect, useRef, useState } from 'react'
import { Phone, ShoppingCart, User, LogOut, ClipboardList, LayoutDashboard, Menu as MenuIcon, X } from 'lucide-react'
import { useCart } from '../../context/CartContext'
import { useAuth } from '../../context/AuthContext'
import { BUSINESS } from '../../config'
import { navigate } from '../../lib/router'

export default function Navbar() {
  const { count, setOpen } = useCart()
  const { user, openAuth, signOut } = useAuth()
  const [menu, setMenu] = useState(false)
  const [mobile, setMobile] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setMenu(false)
    document.addEventListener('click', close)
    return () => document.removeEventListener('click', close)
  }, [])

  const go = (p) => {
    setMenu(false)
    setMobile(false)
    navigate(p)
  }

  const links = [
    ['#menu', 'Menú'],
    ['#opiniones', 'Opiniones'],
    ['#contacto', 'Contacto'],
  ]

  return (
    <nav className="bg-white/95 backdrop-blur-sm shadow-sm fixed w-full top-0 z-40">
      <div className="container mx-auto px-4 sm:px-6 py-3">
        <div className="flex justify-between items-center gap-3">
          <a href="#" onClick={(e) => (e.preventDefault(), go('/'))} className="flex items-center gap-2 shrink-0">
            <span className="text-3xl">🥪</span>
            <span className="font-heading text-xl font-bold text-accent-900">Torti-Sandwich</span>
          </a>

          <div className="hidden md:flex items-center gap-8">
            {links.map(([h, l]) => (
              <a key={h} href={h} className="text-accent-700 hover:text-primary-500 font-medium transition-colors">
                {l}
              </a>
            ))}
          </div>

          <div className="flex items-center gap-1 sm:gap-3">
            <a
              href={`tel:${BUSINESS.phoneTel}`}
              className="hidden lg:flex items-center gap-2 text-primary-600 font-medium px-2"
            >
              <Phone className="w-5 h-5" />
              <span>{BUSINESS.phoneDisplay}</span>
            </a>

            <button
              onClick={() => setOpen(true)}
              className="relative p-2 rounded-full hover:bg-primary-50 text-accent-800"
              aria-label={`Abrir carrito (${count} productos)`}
              data-testid="open-cart"
            >
              <ShoppingCart className="w-6 h-6" />
              {count > 0 && (
                <span className="absolute -top-0.5 -right-0.5 bg-primary-500 text-white text-xs font-bold min-w-[20px] h-5 px-1 rounded-full flex items-center justify-center">
                  {count}
                </span>
              )}
            </button>

            {user ? (
              <div className="relative" ref={ref}>
                <button
                  onClick={() => setMenu((m) => !m)}
                  className="flex items-center gap-2 p-2 rounded-full hover:bg-primary-50 text-accent-800"
                  aria-label="Menú de cuenta"
                  aria-haspopup="menu"
                  aria-expanded={menu}
                >
                  <span className="w-8 h-8 rounded-full bg-primary-500 text-white font-bold flex items-center justify-center">
                    {(user.name || user.email || '?').charAt(0).toUpperCase()}
                  </span>
                  <span className="hidden sm:inline font-medium max-w-[120px] truncate">{user.name?.split(' ')[0]}</span>
                </button>
                {menu && (
                  <div role="menu" className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-xl border border-accent-100 py-2">
                    <p className="px-4 py-2 text-xs text-accent-500 truncate">{user.email}</p>
                    <button onClick={() => go('/pedidos')} className="w-full flex items-center gap-3 px-4 py-2 hover:bg-primary-50 text-left">
                      <ClipboardList className="w-4 h-4" /> Mis pedidos
                    </button>
                    {user.isAdmin && (
                      <button onClick={() => go('/admin')} className="w-full flex items-center gap-3 px-4 py-2 hover:bg-primary-50 text-left">
                        <LayoutDashboard className="w-4 h-4" /> Panel de pedidos
                      </button>
                    )}
                    <button
                      onClick={async () => {
                        setMenu(false)
                        navigate('/')
                        await signOut()
                      }}
                      className="w-full flex items-center gap-3 px-4 py-2 hover:bg-primary-50 text-left text-warm-600"
                    >
                      <LogOut className="w-4 h-4" /> Cerrar sesión
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                onClick={() => openAuth('login')}
                aria-label="Entrar"
                className="flex items-center gap-2 px-3 sm:px-4 py-2 rounded-full bg-accent-900 text-white font-medium hover:bg-accent-800"
              >
                <User className="w-4 h-4" />
                <span className="hidden sm:inline">Entrar</span>
              </button>
            )}

            <button className="md:hidden p-2" onClick={() => setMobile((m) => !m)} aria-label="Menú">
              {mobile ? <X className="w-6 h-6" /> : <MenuIcon className="w-6 h-6" />}
            </button>
          </div>
        </div>
        {mobile && (
          <div className="md:hidden flex flex-col pt-3 pb-1 border-t mt-3">
            {links.map(([h, l]) => (
              <a key={h} href={h} onClick={() => setMobile(false)} className="py-2 text-accent-800 font-medium">
                {l}
              </a>
            ))}
            <a href={`tel:${BUSINESS.phoneTel}`} className="py-2 text-primary-600 font-medium flex items-center gap-2">
              <Phone className="w-4 h-4" /> {BUSINESS.phoneDisplay}
            </a>
          </div>
        )}
      </div>
    </nav>
  )
}
