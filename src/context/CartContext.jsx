import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { api } from '../lib/backend'
import { MENU } from '../data/menu'
import { useAuth } from './AuthContext'

const CartCtx = createContext(null)
const LS_CART = 'ts_cart'

const loadGuestCart = () => {
  try {
    const v = JSON.parse(localStorage.getItem(LS_CART) || '[]')
    return Array.isArray(v) ? v : []
  } catch {
    return []
  }
}

const saveGuestCart = (items) => {
  try {
    localStorage.setItem(LS_CART, JSON.stringify(items))
  } catch {
    /* ignore */
  }
}

function mergeCartItems(base, incoming) {
  const merged = [...base]
  for (const item of incoming) {
    const qty = Math.max(1, Math.min(20, Math.floor(Number(item.qty) || 1)))
    const note = String(item.note || '').slice(0, 140)
    const idx = merged.findIndex((x) => x.id === item.id)
    if (idx >= 0) {
      merged[idx] = {
        ...merged[idx],
        qty: Math.min(20, merged[idx].qty + qty),
        note: note || merged[idx].note,
      }
    } else {
      merged.push({ id: item.id, qty, note })
    }
  }
  return merged
}

export function CartProvider({ children }) {
  const { user, loading: authLoading } = useAuth()
  const [items, setItems] = useState(loadGuestCart) // [{id, qty, note}]
  const [catalog, setCatalog] = useState(MENU)
  const [open, setOpen] = useState(false)
  const [toast, setToast] = useState(null)
  const [preferredMode, setPreferredMode] = useState('domicilio')
  const syncedUserIdRef = useRef(null)
  const prevUserIdRef = useRef(null)

  useEffect(() => {
    api.fetchCatalog().then(setCatalog).catch(() => {})
  }, [])

  // Sincronización entre carrito de visitante (localStorage) y carrito del usuario (BD / perfil)
  useEffect(() => {
    if (authLoading) return
    let alive = true

    if (user?.id) {
      if (syncedUserIdRef.current === user.id) return
      const guestItems = loadGuestCart()
      api
        .getCart(user)
        .then((remoteItems) => {
          if (!alive) return
          const merged = guestItems.length ? mergeCartItems(remoteItems, guestItems) : remoteItems
          syncedUserIdRef.current = user.id
          prevUserIdRef.current = user.id
          setItems(merged)
          if (guestItems.length) {
            saveGuestCart([])
            api.saveCart(user, merged).catch(() => {})
          }
        })
        .catch(() => {
          if (!alive) return
          syncedUserIdRef.current = user.id
          prevUserIdRef.current = user.id
        })
    } else if (prevUserIdRef.current) {
      // Al cerrar sesión, vuelve al carrito de visitante sin exponer ítems de la cuenta anterior
      prevUserIdRef.current = null
      syncedUserIdRef.current = null
      setItems(loadGuestCart())
    }

    return () => {
      alive = false
    }
  }, [user, authLoading])

  // Persistencia automática: en BD cuando hay sesión, o en localStorage para visitantes
  useEffect(() => {
    if (authLoading) return
    if (user?.id) {
      if (syncedUserIdRef.current !== user.id) return
      api.saveCart(user, items).catch(() => {})
    } else {
      saveGuestCart(items)
    }
  }, [items, user, authLoading])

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
      const valid = orderItems.filter((item) => catalog.some((c) => c.id === item.id))
      return mergeCartItems(prev, valid)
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
