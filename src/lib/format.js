import { BUSINESS } from '../config.js'

const money = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' })
export const formatMoney = (n) => money.format(Number(n) || 0)

export const formatDate = (iso) =>
  new Date(iso).toLocaleString('es-MX', {
    timeZone: BUSINESS.timezone,
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })

export function currentHour(date = new Date()) {
  const h = new Intl.DateTimeFormat('en-US', {
    timeZone: BUSINESS.timezone,
    hour: 'numeric',
    hourCycle: 'h23',
  }).format(date)
  return Number(h)
}

export function isOpenNow(date = new Date()) {
  const h = currentHour(date)
  const { openHour, closeHour } = BUSINESS
  if (closeHour > openHour) return h >= openHour && h < closeHour
  return h >= openHour || h < closeHour // horario que cruza medianoche
}

export function formatHour12(hour) {
  const h = ((Number(hour) % 24) + 24) % 24
  const suffix = h >= 12 ? 'p.m.' : 'a.m.'
  const h12 = h % 12 === 0 ? 12 : h % 12
  return `${h12}:00 ${suffix}`
}

export const BUSINESS_HOURS_TEXT = `${formatHour12(BUSINESS.openHour)} a ${formatHour12(BUSINESS.closeHour)}`

export function businessDateKey(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date)
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: BUSINESS.timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d)
}

export const onlyDigits = (s) => String(s || '').replace(/\D/g, '')
export const isValidPhone = (s) => onlyDigits(s).length === 10
export const isValidEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(s || '').trim())
