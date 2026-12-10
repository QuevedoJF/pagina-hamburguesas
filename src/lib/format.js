import { BUSINESS } from '../config'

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

export const onlyDigits = (s) => String(s || '').replace(/\D/g, '')
export const isValidPhone = (s) => onlyDigits(s).length === 10
export const isValidEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(s || '').trim())
