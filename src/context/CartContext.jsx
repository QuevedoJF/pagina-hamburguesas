import React, { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { api } from '../lib/backend'
import { MENU } from '../data/menu'

const CartCtx = createContext(null)
const LS_CART = 'ts_cart'

const load = () => {
  try {
    const v = JSON.parse(localStorage.getItem(LS_CART) || '[]')
    return Array.isArray(v) ? v : []
  } catch {
    return []
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(load) // [{id, qty, note}]
  const [catalog, setCatalog] = useState(MENU)
  const [open, setOpen] = useState(false)
  const [toast, setToast] = useState(null)

  useEffect(() => {
    api.fetchCatalog().then(setCatalog).catch(() => {})
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(LS_CART, JSON.stringify(items))
    } catch {
      /* ignore */
    }
  }, [items])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 2500)
    return () => clearTimeout(t)
  }, [toast])

  const lines = useMemo(
    () =>
      items
        .map((i) => {
          const p = catalog.find((c) => c.id === i.id)
          return p ? { ...i, product: p, lineTotal: p.price * i.qty } : null
        })
        .filter(Boolean),
    [items, catalog]
  )
  const count = lines.reduce((s, l) => s + l.qty, 0)
  const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0)

  const add = (id, qty = 1) => {
    setItems((prev) => {
      const ex = prev.find((p) => p.id === id)
      if (ex) return prev.map((p) => (p.id === id ? { ...p, qty: Math.min(20, p.qty + qty) } : p))
      return [...prev, { id, qty, note: '' }]
    })
    const p = catalog.find((c) => c.id === id)
    setToast(`${p?.name || 'Producto'} agregado al carrito`)
  }
  const setQty = (id, qty) =>
    setItems((prev) =>
      qty <= 0 ? prev.filter((p) => p.id !== id) : prev.map((p) => (p.id === id ? { ...p, qty: Math.min(20, qty) } : p))
    )
  const setNote = (id, note) => setItems((prev) => prev.map((p) => (p.id === id ? { ...p, note } : p)))
  const remove = (id) => setItems((prev) => prev.filter((p) => p.id !== id))
  const clear = () => setItems([])
  const qtyOf = (id) => items.find((i) => i.id === id)?.qty || 0

  return (
    <CartCtx.Provider
      value={{ items, lines, count, subtotal, catalog, add, setQty, setNote, remove, clear, qtyOf, open, setOpen, toast, setToast }}
    >
      {children}
    </CartCtx.Provider>
  )
}

export const useCart = () => useContext(CartCtx)
