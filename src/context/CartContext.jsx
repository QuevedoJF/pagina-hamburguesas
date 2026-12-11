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
  const [preferredMode, setPreferredMode] = useState('domicilio')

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

  const add = (id, qty = 1, note = '') => {
    setItems((prev) => {
      const ex = prev.find((p) => p.id === id)
      if (ex) {
        return prev.map((p) =>
          p.id === id ? { ...p, qty: Math.min(20, p.qty + qty), note: note || p.note } : p
        )
      }
      return [...prev, { id, qty: Math.min(20, qty), note: (note || '').slice(0, 140) }]
    })
    const p = catalog.find((c) => c.id === id)
    setToast(`${p?.name || 'Producto'} agregado al carrito`)
  }
  const addMany = (orderItems) => {
    if (!Array.isArray(orderItems) || !orderItems.length) return
    setItems((prev) => {
      const next = [...prev]
      for (const item of orderItems) {
        if (!catalog.some((c) => c.id === item.id)) continue
        const idx = next.findIndex((p) => p.id === item.id)
        const cleanNote = (item.note || '').slice(0, 140)
        if (idx >= 0) {
          next[idx] = {
            ...next[idx],
            qty: Math.min(20, next[idx].qty + (Number(item.qty) || 1)),
            note: cleanNote || next[idx].note,
          }
        } else {
          next.push({ id: item.id, qty: Math.min(20, Number(item.qty) || 1), note: cleanNote })
        }
      }
      return next
    })
    setToast('Productos agregados al carrito')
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
      value={{
        items,
        lines,
        count,
        subtotal,
        catalog,
        add,
        addMany,
        setQty,
        setNote,
        remove,
        clear,
        qtyOf,
        open,
        setOpen,
        toast,
        setToast,
        preferredMode,
        setPreferredMode,
      }}
    >
      {children}
    </CartCtx.Provider>
  )
}

export const useCart = () => useContext(CartCtx)
