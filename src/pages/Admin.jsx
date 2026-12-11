import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { RefreshCw, Phone, MapPin } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { api, MODE } from '../lib/backend'
import { businessDateKey, formatDate, formatMoney } from '../lib/format'
import { ORDER_MODES, ORDER_STATUS, PAYMENT_METHODS } from '../config'
import { StatusBadge } from './MyOrders'

const ACTIVE = ['recibido', 'preparando', 'en_camino', 'listo']

export default function Admin() {
  const { user, loading } = useAuth()
  const [orders, setOrders] = useState([])
  const [filter, setFilter] = useState('activos')
  const [refreshing, setRefreshing] = useState(false)
  const [updatingId, setUpdatingId] = useState(null)
  const [error, setError] = useState(null)
  const known = useRef(null)

  const load = useCallback(async () => {
    setRefreshing(true)
    try {
      const list = await api.listAllOrders()
      if (known.current && list.some((o) => !known.current.has(o.id))) {
        try {
          const ctx = new (window.AudioContext || window.webkitAudioContext)()
          const osc = ctx.createOscillator()
          osc.frequency.value = 880
          osc.connect(ctx.destination)
          osc.onended = () => ctx.close().catch(() => {})
          osc.start()
          osc.stop(ctx.currentTime + 0.4)
        } catch {
          /* sin audio */
        }
        document.title = '🔔 Nuevo pedido · Torti-Sandwich'
      }
      known.current = new Set(list.map((o) => o.id))
      setOrders(list)
      setError(null)
    } catch (e) {
      setError(e.message)
    } finally {
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    if (!user?.isAdmin) return
    const prevTitle = document.title
    const resetTitle = () => {
      document.title = 'Panel · Torti-Sandwich'
    }
    resetTitle()
    window.addEventListener('focus', resetTitle)
    load()
    const t = setInterval(load, 15000)
    return () => {
      clearInterval(t)
      window.removeEventListener('focus', resetTitle)
      document.title = prevTitle
    }
  }, [user, load])

  const shown = useMemo(
    () => orders.filter((o) => (filter === 'activos' ? ACTIVE.includes(o.status) : filter === 'todos' ? true : o.status === filter)),
    [orders, filter]
  )
  const today = businessDateKey()
  const todays = orders.filter((o) => businessDateKey(o.createdAt) === today && o.status !== 'cancelado')

  const change = async (id, status) => {
    setUpdatingId(id)
    setOrders((os) => os.map((o) => (o.id === id ? { ...o, status } : o)))
    try {
      await api.updateOrderStatus(id, status)
    } catch (e) {
      setError(e.message)
      load()
    } finally {
      setUpdatingId(null)
    }
  }

  if (loading)
    return (
      <section className="pt-24 pb-24 bg-primary-50 min-h-screen" aria-busy="true">
        <div className="container mx-auto px-4 sm:px-6 space-y-6 animate-pulse">
          <div className="h-9 w-56 bg-primary-200/70 rounded-xl" />
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
            <div className="h-64 bg-white rounded-2xl shadow" />
            <div className="h-64 bg-white rounded-2xl shadow" />
            <div className="h-64 bg-white rounded-2xl shadow" />
          </div>
        </div>
      </section>
    )
  if (MODE !== 'supabase' || !user?.isAdmin)
    return (
      <section className="pt-28 pb-24 container mx-auto px-6 max-w-xl text-center">
        <h1 className="font-heading text-3xl font-bold mb-4">Panel de pedidos</h1>
        <p className="text-accent-700">
          {MODE !== 'supabase'
            ? 'El panel se activa al conectar Supabase (ver README). Mientras tanto, los pedidos llegan por WhatsApp.'
            : 'Tu cuenta no tiene permisos de administrador.'}
        </p>
      </section>
    )

  return (
    <section className="pt-24 pb-24 bg-primary-50 min-h-screen">
      <div className="container mx-auto px-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <h1 className="font-heading text-3xl font-bold text-accent-900">Panel de pedidos</h1>
          <div className="flex gap-3 items-center">
            <div className="bg-white rounded-xl px-4 py-2 shadow text-sm">
              Hoy: <strong>{todays.length}</strong> pedidos · <strong>{formatMoney(todays.reduce((s, o) => s + o.total, 0))}</strong>
            </div>
            <button
              onClick={load}
              disabled={refreshing}
              className="p-2 rounded-full bg-white shadow disabled:opacity-50"
              aria-label="Actualizar"
            >
              <RefreshCw className={`w-5 h-5 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 mb-6">
          {[['activos', 'Activos'], ...Object.entries(ORDER_STATUS).map(([k, v]) => [k, v.label]), ['todos', 'Todos']].map(([k, l]) => (
            <button key={k} onClick={() => setFilter(k)} className={`px-4 py-2 rounded-full text-sm font-medium ${filter === k ? 'bg-accent-900 text-white' : 'bg-white text-accent-800 shadow'}`}>
              {l}
            </button>
          ))}
        </div>
        {error && <p className="bg-warm-50 text-warm-700 rounded-lg px-4 py-3 mb-4">{error}</p>}
        {shown.length === 0 ? (
          <p className="text-accent-600">No hay pedidos en esta vista.</p>
        ) : (
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
            {shown.map((o) => (
              <article key={o.id} className="bg-white rounded-2xl p-5 shadow flex flex-col">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <p className="font-bold text-lg">{o.code}</p>
                    <p className="text-xs text-accent-600">{formatDate(o.createdAt)}</p>
                  </div>
                  <StatusBadge status={o.status} />
                </div>
                <p className="font-medium">{o.name}</p>
                <a href={`tel:${o.phone}`} className="text-sm text-primary-600 flex items-center gap-1"><Phone className="w-3 h-3" /> {o.phone}</a>
                <p className="text-sm mt-1"><strong>{ORDER_MODES[o.mode]}</strong></p>
                {o.address && <p className="text-sm text-accent-700 flex gap-1"><MapPin className="w-3 h-3 mt-1 shrink-0" />{o.address}</p>}
                <ul className="text-sm my-3 space-y-1 border-y py-2 flex-1">
                  {o.items.map((i) => (
                    <li key={i.id}><strong>{i.qty}×</strong> {i.name}{i.note && <em className="text-warm-700"> — {i.note}</em>}</li>
                  ))}
                </ul>
                {o.notes && <p className="text-sm italic mb-2">“{o.notes}”</p>}
                <p className="text-sm">
                  {PAYMENT_METHODS[o.payment]}
                  {o.cashWith ? ` · paga con ${formatMoney(o.cashWith)} (cambio ${formatMoney(Math.max(0, o.cashWith - o.total))})` : ''}
                </p>
                <div className="flex justify-between items-center mt-3 gap-2">
                  <span className="font-bold text-xl">{formatMoney(o.total)}</span>
                  <select
                    value={o.status}
                    disabled={updatingId === o.id}
                    onChange={(e) => change(o.id, e.target.value)}
                    className="border rounded-lg px-3 py-2 text-sm disabled:opacity-60"
                    aria-label="Cambiar estado"
                  >
                    {Object.entries(ORDER_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                  </select>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
