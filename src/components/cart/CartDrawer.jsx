import React, { useEffect } from 'react'
import { X, Plus, Minus, Trash2, ShoppingBag } from 'lucide-react'
import { useCart } from '../../context/CartContext'
import { useAuth } from '../../context/AuthContext'
import { BUSINESS_HOURS_TEXT, formatMoney, isOpenNow } from '../../lib/format'
import { navigate } from '../../lib/router'
import { BUSINESS } from '../../config'

export default function CartDrawer() {
  const { lines, subtotal, count, open, setOpen, setQty, setNote, remove, clear } = useCart()
  const { user, openAuth } = useAuth()

  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, setOpen])

  const checkout = () => {
    setOpen(false)
    if (user) navigate('/checkout')
    else openAuth('login', () => navigate('/checkout'))
  }

  return (
    <div
      className={`fixed inset-0 z-50 transition-[visibility] duration-300 ${open ? 'visible' : 'invisible pointer-events-none'}`}
      aria-hidden={!open}
    >
      <div
        className={`absolute inset-0 bg-black/40 transition-opacity ${open ? 'opacity-100' : 'opacity-0'}`}
        onClick={() => setOpen(false)}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Carrito"
        className={`absolute right-0 top-0 h-full w-full max-w-md bg-white shadow-2xl flex flex-col transition-transform duration-300 ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <header className="flex items-center justify-between gap-2 px-6 py-4 border-b">
          <h2 className="font-heading text-2xl font-bold text-accent-900">Tu pedido ({count})</h2>
          <div className="flex items-center gap-1">
            {lines.length > 0 && (
              <button
                type="button"
                onClick={clear}
                data-testid="clear-cart"
                className="text-xs font-medium text-warm-600 hover:text-warm-700 hover:bg-warm-50 px-2.5 py-1.5 rounded-full transition whitespace-nowrap"
              >
                Vaciar carrito
              </button>
            )}
            <button onClick={() => setOpen(false)} className="p-2 rounded-full hover:bg-accent-50" aria-label="Cerrar carrito">
              <X className="w-6 h-6" />
            </button>
          </div>
        </header>

        {lines.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center px-8">
            <ShoppingBag className="w-16 h-16 text-primary-300 mb-4" />
            <p className="text-lg font-bold text-accent-900 mb-1">Tu carrito está vacío</p>
            <p className="text-accent-600 mb-6">Agrega unas tortas bien cargadas para empezar.</p>
            <button
              className="btn-primary !py-3"
              onClick={() => {
                setOpen(false)
                navigate('/')
                setTimeout(() => document.getElementById('menu')?.scrollIntoView({ behavior: 'smooth' }), 50)
              }}
            >
              Ver menú
            </button>
          </div>
        ) : (
          <>
            <ul className="flex-1 overflow-y-auto divide-y px-6">
              {lines.map((l) => (
                <li key={l.id} className="py-4">
                  <div className="flex gap-4">
                    <img src={l.product.image} alt="" className="w-20 h-20 rounded-xl object-cover bg-primary-100" />
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between gap-2">
                        <p className="font-bold text-accent-900">{l.product.name}</p>
                        <button onClick={() => remove(l.id)} className="text-accent-400 hover:text-warm-600" aria-label={`Eliminar ${l.product.name}`}>
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <p className="text-sm text-accent-600">{formatMoney(l.product.price)} c/u</p>
                      <div className="flex items-center justify-between mt-2">
                        <div className="flex items-center gap-3">
                          <button onClick={() => setQty(l.id, l.qty - 1)} className="w-8 h-8 rounded-full border flex items-center justify-center" aria-label="Quitar uno">
                            <Minus className="w-4 h-4" />
                          </button>
                          <span className="font-bold w-5 text-center">{l.qty}</span>
                          <button onClick={() => setQty(l.id, l.qty + 1)} className="w-8 h-8 rounded-full border flex items-center justify-center" aria-label="Agregar uno">
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>
                        <span className="font-bold text-accent-900">{formatMoney(l.lineTotal)}</span>
                      </div>
                    </div>
                  </div>
                  <input
                    value={l.note}
                    onChange={(e) => setNote(l.id, e.target.value.slice(0, 140))}
                    placeholder="Indicaciones (ej. sin cebolla, extra chipotle)"
                    className="mt-3 w-full text-sm border border-accent-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-300"
                  />
                </li>
              ))}
            </ul>
            <footer className="border-t px-6 py-5 space-y-3 bg-primary-50/50">
              <div className="flex justify-between text-lg">
                <span className="text-accent-700">Subtotal</span>
                <span className="font-bold text-accent-900">{formatMoney(subtotal)}</span>
              </div>
              <p className="text-xs text-accent-600">Envío a domicilio: {formatMoney(BUSINESS.deliveryFee)}. Para llevar: sin costo.</p>
              {!isOpenNow() && (
                <p className="text-sm bg-warm-100 text-warm-800 rounded-lg px-3 py-2">
                  Ahorita estamos cerrados (abrimos de {BUSINESS_HOURS_TEXT}). Puedes dejar tu carrito listo.
                </p>
              )}
              <button onClick={checkout} className="btn-primary w-full !py-3" data-testid="go-checkout">
                {user ? 'Continuar con el pedido' : 'Inicia sesión para pedir'}
              </button>
            </footer>
          </>
        )}
      </aside>
    </div>
  )
}
