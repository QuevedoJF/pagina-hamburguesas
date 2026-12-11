// Capa de datos única. Con VITE_SUPABASE_URL/ANON_KEY usa Supabase (cuentas reales,
// pedidos centralizados y panel de admin). Sin ellas funciona en modo local
// (cuentas y pedidos guardados en el navegador; el pedido llega al negocio por WhatsApp).
import { supabase, hasSupabase } from './supabase.js'
import { MENU } from '../data/menu.js'
import { BUSINESS } from '../config.js'
import { isValidEmail } from './format.js'
import {
  consumeLocalCaptcha,
  formatCountdown,
  getLoginStatus,
  hasTurnstile,
  recordFailedLogin,
  resetLoginGuard,
} from './loginGuard.js'

export const MODE = hasSupabase ? 'supabase' : 'local'

/* ---------- utilidades comunes ---------- */
const LS_USERS = 'ts_users'
const LS_SESSION = 'ts_session'
const LS_ORDERS = 'ts_orders'
const LS_USER_CART_PREFIX = 'ts_cart_user_'

const normalizeEmail = (email) => String(email || '').trim().toLowerCase()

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

// Fallback SHA-256 puro en JS para entornos HTTP locales sin crypto.subtle
function sha256Fallback(ascii) {
  const rightRotate = (v, a) => (v >>> a) | (v << (32 - a))
  const maxWord = 2 ** 32
  const bytes = new TextEncoder().encode(ascii)
  const words = []
  for (let i = 0; i < bytes.length; i++) words[i >> 2] |= bytes[i] << (24 - (i % 4) * 8)
  words[bytes.length >> 2] |= 0x80 << (24 - (bytes.length % 4) * 8)
  const bitLen = bytes.length * 8
  const totalWords = (((bytes.length + 8) >> 6) + 1) * 16
  while (words.length < totalWords) words.push(0)
  words[totalWords - 2] = Math.floor(bitLen / maxWord)
  words[totalWords - 1] = bitLen >>> 0

  const hash = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]
  const k = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]

  const w = new Array(64)
  for (let j = 0; j < words.length; j += 16) {
    for (let i = 0; i < 16; i++) w[i] = words[j + i]
    for (let i = 16; i < 64; i++) {
      const s0 = rightRotate(w[i - 15], 7) ^ rightRotate(w[i - 15], 18) ^ (w[i - 15] >>> 3)
      const s1 = rightRotate(w[i - 2], 17) ^ rightRotate(w[i - 2], 19) ^ (w[i - 2] >>> 10)
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0
    }
    let [a, b, c, d, e, f, g, h] = hash
    for (let i = 0; i < 64; i++) {
      const S1 = rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)
      const ch = (e & f) ^ (~e & g)
      const t1 = (h + S1 + ch + k[i] + w[i]) | 0
      const S0 = rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)
      const maj = (a & b) ^ (a & c) ^ (b & c)
      const t2 = (S0 + maj) | 0
      h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0
    }
    hash[0] = (hash[0] + a) | 0; hash[1] = (hash[1] + b) | 0
    hash[2] = (hash[2] + c) | 0; hash[3] = (hash[3] + d) | 0
    hash[4] = (hash[4] + e) | 0; hash[5] = (hash[5] + f) | 0
    hash[6] = (hash[6] + g) | 0; hash[7] = (hash[7] + h) | 0
  }
  return hash.map((v) => (v >>> 0).toString(16).padStart(8, '0')).join('')
}

async function sha256(text) {
  if (typeof crypto !== 'undefined' && crypto.subtle?.digest) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
  }
  return sha256Fallback(text)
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
  if (m.includes('invalid login') || m.includes('invalid credentials'))
    return 'Correo electrónico o contraseña incorrectos.'
  if (m.includes('already registered') || m.includes('already been registered'))
    return 'Ese correo ya está registrado. Inicia sesión.'
  if (m.includes('email not confirmed')) return 'Confirma tu correo antes de iniciar sesión (revisa tu bandeja).'
  if (m.includes('password should be')) return 'La contraseña debe tener al menos 6 caracteres.'
  if (m.includes('rate limit')) return 'Demasiados intentos. Espera un momento e inténtalo de nuevo.'
  if (m.includes('captcha')) return 'La verificación CAPTCHA falló. Inténtalo de nuevo.'
  if (m.includes('cerrado')) return msg
  if (m.includes('failed to fetch')) return 'Sin conexión. Revisa tu internet.'
  return msg || 'Ocurrió un error. Inténtalo de nuevo.'
}

function normalizeOrder(o) {
  const items =
    Array.isArray(o.order_items) && o.order_items.length
      ? o.order_items.map((it) => ({
          id: it.product_id,
          name: it.product_name,
          price: Number(it.unit_price),
          qty: Number(it.quantity),
          note: it.note || '',
          lineTotal: Number(it.line_total),
        }))
      : o.items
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
    items,
    subtotal: Number(o.subtotal),
    deliveryFee: Number(o.delivery_fee ?? o.deliveryFee),
    total: Number(o.total),
    userId: o.user_id ?? o.userId,
  }
}

function authError(message, code) {
  const err = new Error(message)
  if (code) err.code = code
  return err
}

function assertCanAttemptLogin(email, captcha) {
  const status = getLoginStatus(email)
  if (status.locked) {
    throw authError(
      `Demasiados intentos fallidos. Inténtalo nuevamente en ${formatCountdown(status.remainingMs)}.`,
      'LOCKED'
    )
  }
  if (status.captchaRequired) {
    if (hasTurnstile) {
      if (!captcha?.token) {
        throw authError('Completa la verificación CAPTCHA para continuar.', 'CAPTCHA_REQUIRED')
      }
    } else {
      const check = consumeLocalCaptcha(captcha?.challengeId, captcha?.answer)
      if (!check.ok) {
        throw authError(check.error, 'CAPTCHA_INVALID')
      }
    }
  }
}

function handleCredentialFailure(email) {
  const next = recordFailedLogin(email)
  if (next.locked) {
    throw authError(
      `Demasiados intentos fallidos. Bloqueo temporal activo por ${formatCountdown(next.remainingMs)}. Después deberás completar un CAPTCHA.`,
      'LOCKED'
    )
  }
  const leftText = next.attemptsLeft === 1 ? 'Te queda 1 intento' : `Te quedan ${next.attemptsLeft} intentos`
  throw authError(
    `Correo electrónico o contraseña incorrectos. ${leftText} antes del bloqueo temporal.`,
    'INVALID_CREDENTIALS'
  )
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
    const e = normalizeEmail(email)
    if (!isValidEmail(e)) throw new Error('Ingresa un correo electrónico válido.')
    if (users.some((u) => u.email === e)) throw new Error('Ese correo ya está registrado. Inicia sesión.')
    const salt = randomId()
    const user = { id: randomId(), name: name.trim(), email: e, phone, salt, hash: await sha256(salt + ':' + password) }
    write(LS_USERS, [...users, user])
    write(LS_SESSION, { userId: user.id })
    return { user: await local.getUser() }
  },
  async signIn({ email, password, captcha }) {
    const e = normalizeEmail(email)
    if (!isValidEmail(e)) throw authError('Ingresa un correo electrónico válido.', 'INVALID_EMAIL')
    assertCanAttemptLogin(e, captcha)
    const u = read(LS_USERS, []).find((x) => x.email === e)
    if (!u || (await sha256(u.salt + ':' + password)) !== u.hash) {
      handleCredentialFailure(e)
    }
    resetLoginGuard(e)
    write(LS_SESSION, { userId: u.id })
    return { user: await local.getUser() }
  },
  async getCart(user) {
    if (!user?.id) return []
    const saved = read(LS_USER_CART_PREFIX + user.id, [])
    return Array.isArray(saved) ? saved : []
  },
  async saveCart(user, items) {
    if (!user?.id) return
    write(LS_USER_CART_PREFIX + user.id, Array.isArray(items) ? items : [])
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
    write(LS_USER_CART_PREFIX + user.id, [])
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
    const knownIds = new Set(MENU.map((m) => m.id))
    const merged = MENU.map((m) => {
      const p = data.find((d) => d.id === m.id)
      return p ? { ...m, name: p.name, price: Number(p.price), active: p.active } : null
    }).filter((p) => p && p.active !== false)
    const extras = data
      .filter((d) => !knownIds.has(d.id) && d.active !== false)
      .map((d) => ({
        id: d.id,
        name: d.name,
        description: 'Especialidad recién agregada al menú.',
        price: Number(d.price),
        category: 'Especiales',
        image: MENU[0].image,
        badge: 'Nuevo',
        badgeColor: 'bg-primary-500',
        active: true,
      }))
    return [...merged, ...extras]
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
    const e = normalizeEmail(email)
    if (!isValidEmail(e)) throw new Error('Ingresa un correo electrónico válido.')
    const { data, error } = await supabase.auth.signUp({
      email: e,
      password,
      options: { data: { full_name: name.trim(), phone } },
    })
    if (error) throw new Error(translate(error.message))
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0)
      throw new Error('Ese correo ya está registrado. Inicia sesión.')
    if (!data.session) return { user: null, needsConfirmation: true }
    return { user: await profileFor(data.user) }
  },
  async signIn({ email, password, captcha }) {
    const e = normalizeEmail(email)
    if (!isValidEmail(e)) throw authError('Ingresa un correo electrónico válido.', 'INVALID_EMAIL')
    assertCanAttemptLogin(e, captcha)
    const payload = { email: e, password }
    if (captcha?.token) payload.options = { captchaToken: captcha.token }
    const { data, error } = await supabase.auth.signInWithPassword(payload)
    if (error) {
      const msg = (error.message || '').toLowerCase()
      if (msg.includes('invalid login') || msg.includes('invalid credentials')) {
        handleCredentialFailure(e)
      }
      if (msg.includes('captcha')) {
        throw authError(translate(error.message), 'CAPTCHA_INVALID')
      }
      throw new Error(translate(error.message))
    }
    resetLoginGuard(e)
    return { user: await profileFor(data.user) }
  },
  async getCart(user) {
    if (!user?.id) return []
    const { data, error } = await supabase
      .from('cart_items')
      .select('product_id,quantity,note')
      .eq('user_id', user.id)
    if (error || !Array.isArray(data)) return []
    return data.map((row) => ({
      id: row.product_id,
      qty: Math.max(1, Math.min(20, Number(row.quantity) || 1)),
      note: row.note || '',
    }))
  },
  async saveCart(user, items) {
    if (!user?.id) return
    const clean = (Array.isArray(items) ? items : []).map((it) => ({
      user_id: user.id,
      product_id: it.id,
      quantity: Math.max(1, Math.min(20, Math.floor(Number(it.qty) || 1))),
      note: String(it.note || '').slice(0, 140),
      updated_at: new Date().toISOString(),
    }))
    if (!clean.length) {
      await supabase.from('cart_items').delete().eq('user_id', user.id)
      return
    }
    await supabase.from('cart_items').upsert(clean, { onConflict: 'user_id,product_id' })
    const keepIds = clean.map((c) => c.product_id)
    const { data: existing } = await supabase.from('cart_items').select('product_id').eq('user_id', user.id)
    const stale = (existing || []).map((r) => r.product_id).filter((id) => !keepIds.includes(id))
    if (stale.length) {
      await supabase.from('cart_items').delete().eq('user_id', user.id).in('product_id', stale)
    }
  },
  async signOut() {
    await supabase.auth.signOut()
  },
  async updateProfile(user, { name, phone }) {
    const { error } = await supabase.from('profiles').update({ full_name: name, phone }).eq('id', user.id)
    if (error) throw new Error(translate(error.message))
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
      .select('*, order_items(product_id,product_name,quantity,unit_price,line_total,note)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(50)
    if (error) throw new Error(translate(error.message))
    return data.map(normalizeOrder)
  },
  async listAllOrders() {
    const { data, error } = await supabase
      .from('orders')
      .select('*, order_items(product_id,product_name,quantity,unit_price,line_total,note)')
      .order('created_at', { ascending: false })
      .limit(200)
    if (error) throw new Error(translate(error.message))
    return data.map(normalizeOrder)
  },
  async updateOrderStatus(id, status) {
    const { error } = await supabase.from('orders').update({ status }).eq('id', id)
    if (error) throw new Error(translate(error.message))
  },
}

export const api = hasSupabase ? remote : local
