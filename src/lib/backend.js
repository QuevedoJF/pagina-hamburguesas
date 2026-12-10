// Capa de datos única. Con VITE_SUPABASE_URL/ANON_KEY usa Supabase (cuentas reales,
// pedidos centralizados y panel de admin). Sin ellas funciona en modo local
// (cuentas y pedidos guardados en el navegador; el pedido llega al negocio por WhatsApp).
import { supabase, hasSupabase } from './supabase'
import { MENU } from '../data/menu'
import { BUSINESS } from '../config'

export const MODE = hasSupabase ? 'supabase' : 'local'

/* ---------- utilidades comunes ---------- */
const LS_USERS = 'ts_users'
const LS_SESSION = 'ts_session'
const LS_ORDERS = 'ts_orders'

const read = (k, d) => {
  try {
    const v = localStorage.getItem(k)
    return v ? JSON.parse(v) : d
  } catch {
    return d
  }
}
const write = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v))
  } catch {
    /* almacenamiento no disponible */
  }
}

async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
}
const randomId = () =>
  (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2))

const makeCode = () => 'TS-' + Date.now().toString(36).toUpperCase().slice(-6)

export function computeTotals(items, mode, catalog) {
  const lines = []
  for (const it of items) {
    const p = catalog.find((c) => c.id === it.id)
    if (!p) throw new Error('Un producto de tu carrito ya no está disponible.')
    const qty = Math.max(1, Math.min(20, Math.floor(Number(it.qty) || 1)))
    lines.push({
      id: p.id,
      name: p.name,
      price: Number(p.price),
      qty,
      note: (it.note || '').slice(0, 140),
      lineTotal: Number(p.price) * qty,
    })
  }
  if (!lines.length) throw new Error('Tu carrito está vacío.')
  const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0)
  const deliveryFee = mode === 'domicilio' ? BUSINESS.deliveryFee : 0
  return { lines, subtotal, deliveryFee, total: subtotal + deliveryFee }
}

const translate = (msg = '') => {
  const m = msg.toLowerCase()
  if (m.includes('invalid login')) return 'Correo o contraseña incorrectos.'
  if (m.includes('already registered') || m.includes('already been registered'))
    return 'Ese correo ya está registrado. Inicia sesión.'
  if (m.includes('email not confirmed')) return 'Confirma tu correo antes de iniciar sesión (revisa tu bandeja).'
  if (m.includes('password should be')) return 'La contraseña debe tener al menos 6 caracteres.'
  if (m.includes('rate limit')) return 'Demasiados intentos. Espera un momento e inténtalo de nuevo.'
  if (m.includes('cerrado')) return msg
  if (m.includes('failed to fetch')) return 'Sin conexión. Revisa tu internet.'
  return msg || 'Ocurrió un error. Inténtalo de nuevo.'
}

function normalizeOrder(o) {
  return {
    id: o.id,
    code: o.code,
    createdAt: o.created_at ?? o.createdAt,
    status: o.status,
    mode: o.mode,
    address: o.address,
    payment: o.payment,
    cashWith: o.cash_with ?? o.cashWith ?? null,
    notes: o.notes,
    name: o.customer_name ?? o.name,
    phone: o.phone,
    items: o.items,
    subtotal: Number(o.subtotal),
    deliveryFee: Number(o.delivery_fee ?? o.deliveryFee),
    total: Number(o.total),
    userId: o.user_id ?? o.userId,
  }
}

/* ---------- implementación local ---------- */
const local = {
  async fetchCatalog() {
    return MENU
  },
  async getUser() {
    const s = read(LS_SESSION, null)
    if (!s) return null
    const u = read(LS_USERS, []).find((x) => x.id === s.userId)
    return u ? { id: u.id, name: u.name, email: u.email, phone: u.phone, isAdmin: false } : null
  },
  onAuthChange() {
    return () => {}
  },
  async signUp({ name, email, phone, password }) {
    const users = read(LS_USERS, [])
    const e = email.trim().toLowerCase()
    if (users.some((u) => u.email === e)) throw new Error('Ese correo ya está registrado. Inicia sesión.')
    const salt = randomId()
    const user = { id: randomId(), name: name.trim(), email: e, phone, salt, hash: await sha256(salt + ':' + password) }
    write(LS_USERS, [...users, user])
    write(LS_SESSION, { userId: user.id })
    return { user: await local.getUser() }
  },
  async signIn({ email, password }) {
    const e = email.trim().toLowerCase()
    const u = read(LS_USERS, []).find((x) => x.email === e)
    if (!u || (await sha256(u.salt + ':' + password)) !== u.hash) throw new Error('Correo o contraseña incorrectos.')
    write(LS_SESSION, { userId: u.id })
    return { user: await local.getUser() }
  },
  async signOut() {
    localStorage.removeItem(LS_SESSION)
  },
  async updateProfile(user, { name, phone }) {
    const users = read(LS_USERS, []).map((u) => (u.id === user.id ? { ...u, name, phone } : u))
    write(LS_USERS, users)
    return local.getUser()
  },
  async placeOrder(user, data) {
    const t = computeTotals(data.items, data.mode, MENU)
    const order = {
      id: randomId(),
      code: makeCode(),
      createdAt: new Date().toISOString(),
      status: 'recibido',
      mode: data.mode,
      address: data.mode === 'domicilio' ? data.address : null,
      payment: data.payment,
      cashWith: data.cashWith || null,
      notes: data.notes,
      name: data.name,
      phone: data.phone,
      items: t.lines,
      subtotal: t.subtotal,
      deliveryFee: t.deliveryFee,
      total: t.total,
      userId: user.id,
    }
    write(LS_ORDERS, [order, ...read(LS_ORDERS, [])])
    return order
  },
  async listMyOrders(user) {
    return read(LS_ORDERS, []).filter((o) => o.userId === user.id)
  },
  async listAllOrders() {
    throw new Error('El panel de administración requiere conectar Supabase.')
  },
  async updateOrderStatus() {
    throw new Error('El panel de administración requiere conectar Supabase.')
  },
}

/* ---------- implementación Supabase ---------- */
async function profileFor(authUser) {
  if (!authUser) return null
  const { data } = await supabase.from('profiles').select('*').eq('id', authUser.id).maybeSingle()
  return {
    id: authUser.id,
    email: authUser.email,
    name: data?.full_name || authUser.user_metadata?.full_name || '',
    phone: data?.phone || authUser.user_metadata?.phone || '',
    isAdmin: Boolean(data?.is_admin),
  }
}

const remote = {
  async fetchCatalog() {
    const { data, error } = await supabase.from('products').select('id,name,price,active')
    if (error || !data?.length) return MENU
    return MENU.map((m) => {
      const p = data.find((d) => d.id === m.id)
      return p ? { ...m, name: p.name, price: Number(p.price), active: p.active } : null
    })
      .filter((p) => p && p.active !== false)
  },
  async getUser() {
    const { data } = await supabase.auth.getSession()
    return profileFor(data.session?.user)
  },
  onAuthChange(cb) {
    const { data } = supabase.auth.onAuthStateChange((_e, session) => {
      setTimeout(async () => cb(await profileFor(session?.user)), 0)
    })
    return () => data.subscription.unsubscribe()
  },
  async signUp({ name, email, phone, password }) {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: { data: { full_name: name.trim(), phone } },
    })
    if (error) throw new Error(translate(error.message))
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0)
      throw new Error('Ese correo ya está registrado. Inicia sesión.')
    if (!data.session) return { user: null, needsConfirmation: true }
    return { user: await profileFor(data.user) }
  },
  async signIn({ email, password }) {
    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password })
    if (error) throw new Error(translate(error.message))
    return { user: await profileFor(data.user) }
  },
  async signOut() {
    await supabase.auth.signOut()
  },
  async updateProfile(user, { name, phone }) {
    await supabase.from('profiles').update({ full_name: name, phone }).eq('id', user.id)
    return { ...user, name, phone }
  },
  async placeOrder(_user, data) {
    const { data: row, error } = await supabase.rpc('place_order', {
      p_items: data.items.map((i) => ({ id: i.id, qty: i.qty, note: i.note || '' })),
      p_mode: data.mode,
      p_address: data.mode === 'domicilio' ? data.address : null,
      p_payment: data.payment,
      p_cash_with: data.cashWith ? Number(data.cashWith) : null,
      p_notes: data.notes || '',
      p_name: data.name,
      p_phone: data.phone,
    })
    if (error) throw new Error(translate(error.message))
    return normalizeOrder(row)
  },
  async listMyOrders(user) {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(50)
    if (error) throw new Error(translate(error.message))
    return data.map(normalizeOrder)
  },
  async listAllOrders() {
    const { data, error } = await supabase.from('orders').select('*').order('created_at', { ascending: false }).limit(200)
    if (error) throw new Error(translate(error.message))
    return data.map(normalizeOrder)
  },
  async updateOrderStatus(id, status) {
    const { error } = await supabase.from('orders').update({ status }).eq('id', id)
    if (error) throw new Error(translate(error.message))
  },
}

export const api = hasSupabase ? remote : local
