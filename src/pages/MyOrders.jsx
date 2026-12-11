import React, { useCallback, useEffect, useState } from 'react'
import { RefreshCw, MessageCircle, RotateCcw, Mail, Phone } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { api, MODE } from '../lib/backend'
import { formatDate, formatMoney } from '../lib/format'
import { orderWhatsAppUrl } from '../lib/whatsapp'
import { navigate } from '../lib/router'
import { ORDER_MODES, ORDER_STATUS, PAYMENT_METHODS } from '../config'

export function StatusBadge({ status }) {
  const s = ORDER_STATUS[status] || { label: status, color: 'bg-gray-100' }
  return <span className={`badge ${s.color}`}>{s.label}</span>
}

export default function MyOrders() {
  const { user, loading, openAuth } = useAuth()
  const { addMany, setOpen } = useCart()
  const [orders, setOrders] = useState(null)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState(null)

  const load = useCallback(async () => {
    if (!user) return
    setRefreshing(true)
    try {
      setOrders(await api.listMyOrders(user))
      setError(null)
    } catch (e) {
      setError(e.message)
    } finally {
      setRefreshing(false)
    }
  }, [user])

  useEffect(() => {
    load()
    if (MODE !== 'supabase') return
    const t = setInterval(load, 30000)
    return () => clearInterval(t)
  }, [load])

  useEffect(() => {
    if (!loading && !user) openAuth('login')
  }, [loading, user, openAuth])

  const reorder = (o) => {
    addMany(o.items)
    setOpen(true)
  }

  if (loading)
    return (
      <section className="pt-24 pb-24 bg-primary-50 min-h-screen" aria-busy="true">
        <div className="container mx-auto px-4 sm:px-6 max-w-3xl space-y-4 animate-pulse">
          <div className="h-9 w-48 bg-primary-200/70 rounded-xl" />
          <div className="h-24 bg-white rounded-2xl shadow" />
          <div className="h-44 bg-white rounded-2xl shadow" />
        </div>
      </section>
    )

  if (!user)
    return (
      <section className="pt-28 pb-24 text-center container mx-auto px-6">
        <h1 className="font-heading text-3xl font-bold mb-4">Inicia sesión para ver tus pedidos</h1>
        <button className="btn-primary" onClick={() => openAuth('login')}>Iniciar sesión</button>
      </section>
    )

  return (
    <section className="pt-24 pb-24 bg-primary-50 min-h-screen">
      <div className="container mx-auto px-4 sm:px-6 max-w-3xl">
        <div className="flex items-center justify-between mb-6">
          <h1 className="font-heading text-3xl md:text-4xl font-bold text-accent-900">Mis pedidos</h1>
          <button
            onClick={load}
            disabled={refreshing}
            className="p-2 rounded-full hover:bg-white transition disabled:opacity-50"
            aria-label="Actualizar"
          >
            <RefreshCw className={`w-5 h-5 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
        </div>

        <div className="bg-white rounded-2xl p-5 shadow mb-6 flex flex-wrap items-center gap-4" data-testid="profile-summary">
          <div className="w-12 h-12 rounded-full bg-primary-500 text-white font-bold text-xl flex items-center justify-center shrink-0">
            {(user.name || user.email || '?').charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-bold text-lg text-accent-900 truncate">Hola, {user.name || 'Cliente'}</p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-accent-600 mt-0.5">
              <span className="inline-flex items-center gap-1.5 break-all">
                <Mail className="w-4 h-4 shrink-0 text-primary-500" /> {user.email}
              </span>
              {user.phone && (
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="w-4 h-4 shrink-0 text-primary-500" /> {user.phone}
                </span>
              )}
            </div>
          </div>
        </div>
        {error && <p className="bg-warm-50 text-warm-700 rounded-lg px-4 py-3 mb-4">{error}</p>}
        {orders === null ? (
          <div className="space-y-4 animate-pulse" aria-busy="true">
            <div className="h-44 bg-white rounded-2xl shadow" />
            <div className="h-44 bg-white rounded-2xl shadow" />
          </div>
        ) : orders.length === 0 ? (
          <div className="bg-white rounded-2xl p-10 text-center shadow">
            <p className="text-lg mb-4">Aún no tienes pedidos.</p>
            <button className="btn-primary" onClick={() => navigate('/')}>Ver menú</button>
          </div>
        ) : (
          <ul className="space-y-4">
            {orders.map((o) => (
              <li key={o.id} className="bg-white rounded-2xl p-6 shadow" data-testid="my-order">
                <div className="flex flex-wrap justify-between items-start gap-2 mb-3">
                  <div>
                    <p className="font-bold text-lg text-accent-900">{o.code}</p>
                    <p className="text-sm text-accent-600">{formatDate(o.createdAt)} · {ORDER_MODES[o.mode]}</p>
                  </div>
                  <StatusBadge status={o.status} />
                </div>
                <ul className="text-sm space-y-1 mb-3">
                  {o.items.map((i) => (
                    <li key={i.id} className="flex justify-between">
                      <span>{i.qty} × {i.name}{i.note ? ` — ${i.note}` : ''}</span>
                      <span>{formatMoney(i.lineTotal)}</span>
                    </li>
                  ))}
                </ul>
                <div className="flex flex-wrap justify-between items-center gap-3 border-t pt-3">
                  <span className="text-sm text-accent-600">{PAYMENT_METHODS[o.payment]}</span>
                  <span className="font-bold text-lg">{formatMoney(o.total)}</span>
                </div>
                <div className="flex flex-wrap gap-2 mt-4">
                  <button onClick={() => reorder(o)} className="flex items-center gap-2 text-sm font-medium px-4 py-2 rounded-full bg-primary-100 text-primary-700 hover:bg-primary-200">
                    <RotateCcw className="w-4 h-4" /> Volver a pedir
                  </button>
                  <a href={orderWhatsAppUrl(o)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm font-medium px-4 py-2 rounded-full bg-green-100 text-green-700 hover:bg-green-200">
                    <MessageCircle className="w-4 h-4" /> {MODE === 'local' ? 'Enviar por WhatsApp' : 'Preguntar por WhatsApp'}
                  </a>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
