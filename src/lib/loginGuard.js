// Control de intentos fallidos, bloqueo temporal progresivo y verificación de CAPTCHA en login.
import { AUTH_SECURITY } from '../config.js'

const LS_GUARD = 'ts_login_guard'
const GLOBAL_KEY = '__global__'
const CHALLENGE_TTL_MS = 2 * 60 * 1000
const CAPTCHA_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export const TURNSTILE_SITE_KEY = import.meta.env?.VITE_TURNSTILE_SITE_KEY || ''
export const hasTurnstile = Boolean(TURNSTILE_SITE_KEY)

// Desafío local en memoria (un solo uso y con expiración)
let activeChallenge = null

const normalizeKey = (email) => String(email || '').trim().toLowerCase()

function readStore() {
  try {
    const raw = localStorage.getItem(LS_GUARD)
    const parsed = raw ? JSON.parse(raw) : {}
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function writeStore(store) {
  try {
    localStorage.setItem(LS_GUARD, JSON.stringify(store))
  } catch {
    /* almacenamiento no disponible */
  }
}

function emptyEntry() {
  return {
    cycleAttempts: 0,
    totalFailed: 0,
    lockouts: 0,
    lockedUntil: 0,
    captchaRequired: false,
    lastFailedAt: 0,
  }
}

function pruneEntry(entry, now) {
  if (!entry) return emptyEntry()
  const windowMs = AUTH_SECURITY.attemptWindowMinutes * 60 * 1000
  const isLocked = entry.lockedUntil > now
  // Si ya expiró el bloqueo y pasó la ventana sin actividad, reinicia el registro
  if (!isLocked && entry.lastFailedAt && now - entry.lastFailedAt > windowMs) {
    return emptyEntry()
  }
  return { ...emptyEntry(), ...entry }
}

function mergeStatus(emailEntry, globalEntry, now) {
  const lockedUntil = Math.max(emailEntry.lockedUntil, globalEntry.lockedUntil)
  const locked = lockedUntil > now
  const remainingMs = locked ? lockedUntil - now : 0
  const cycleAttempts = Math.max(emailEntry.cycleAttempts, globalEntry.cycleAttempts)
  const totalFailed = Math.max(emailEntry.totalFailed, globalEntry.totalFailed)
  const attemptsLeft = locked ? 0 : Math.max(0, AUTH_SECURITY.maxAttempts - cycleAttempts)
  const captchaRequired =
    emailEntry.captchaRequired ||
    globalEntry.captchaRequired ||
    totalFailed >= AUTH_SECURITY.captchaAfterAttempts

  return {
    locked,
    lockedUntil,
    remainingMs,
    cycleAttempts,
    totalFailed,
    attemptsLeft,
    captchaRequired,
    maxAttempts: AUTH_SECURITY.maxAttempts,
  }
}

export function getLoginStatus(email = '', now = Date.now()) {
  const store = readStore()
  const key = normalizeKey(email)
  const globalEntry = pruneEntry(store[GLOBAL_KEY], now)
  const emailEntry = key ? pruneEntry(store[key], now) : emptyEntry()
  return mergeStatus(emailEntry, globalEntry, now)
}

function applyFailure(entry, now) {
  const next = pruneEntry(entry, now)
  if (next.lockedUntil > now) return next

  next.cycleAttempts += 1
  next.totalFailed += 1
  next.lastFailedAt = now

  if (next.totalFailed >= AUTH_SECURITY.captchaAfterAttempts) {
    next.captchaRequired = true
  }

  if (next.cycleAttempts >= AUTH_SECURITY.maxAttempts) {
    next.lockouts += 1
    const rawSec = AUTH_SECURITY.lockoutSeconds * Math.pow(2, next.lockouts - 1)
    const lockSec = Math.min(rawSec, AUTH_SECURITY.maxLockoutSeconds)
    next.lockedUntil = now + lockSec * 1000
    next.cycleAttempts = 0
    next.captchaRequired = true
  }

  return next
}

export function recordFailedLogin(email = '', now = Date.now()) {
  const store = readStore()
  const key = normalizeKey(email)

  store[GLOBAL_KEY] = applyFailure(store[GLOBAL_KEY], now)
  if (key) {
    store[key] = applyFailure(store[key], now)
  }

  writeStore(store)
  return getLoginStatus(key, now)
}

export function resetLoginGuard(email = '') {
  const store = readStore()
  const key = normalizeKey(email)
  if (key) delete store[key]
  delete store[GLOBAL_KEY]
  writeStore(store)
  activeChallenge = null
}

export function formatCountdown(ms) {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000))
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

/* ---------- Desafío CAPTCHA local (Canvas) ---------- */
function randomChars(length = 6) {
  const bytes = new Uint8Array(length)
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes)
  } else {
    for (let i = 0; i < length; i++) bytes[i] = Math.floor(Math.random() * 256)
  }
  return Array.from(bytes, (b) => CAPTCHA_ALPHABET[b % CAPTCHA_ALPHABET.length]).join('')
}

export function createLocalCaptcha() {
  const id = randomChars(10)
  const code = randomChars(6)
  activeChallenge = {
    id,
    code,
    expiresAt: Date.now() + CHALLENGE_TTL_MS,
    used: false,
  }
  return { id, code }
}

export function consumeLocalCaptcha(challengeId, answer) {
  if (!activeChallenge) {
    return { ok: false, error: 'Genera un nuevo código CAPTCHA e inténtalo de nuevo.' }
  }
  const ch = activeChallenge
  // Un solo uso: invalidar al verificar
  activeChallenge = null

  if (ch.used || ch.id !== challengeId || Date.now() > ch.expiresAt) {
    return { ok: false, error: 'El código CAPTCHA expiró. Completa el nuevo código.' }
  }
  const normalized = String(answer || '').trim().toUpperCase()
  if (!normalized || normalized !== ch.code) {
    return { ok: false, error: 'El código CAPTCHA es incorrecto. Inténtalo de nuevo.' }
  }
  return { ok: true }
}
