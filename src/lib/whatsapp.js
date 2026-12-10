import { BUSINESS, ORDER_MODES, PAYMENT_METHODS } from '../config'
import { formatMoney } from './format'

export function orderWhatsAppUrl(order) {
  const lines = [
    `*Nuevo pedido ${order.code}* 🥪`,
    '',
    ...order.items.map((i) => `• ${i.qty} x ${i.name} — ${formatMoney(i.lineTotal)}${i.note ? `\n   _Nota: ${i.note}_` : ''}`),
    '',
    `Subtotal: ${formatMoney(order.subtotal)}`,
    order.deliveryFee ? `Envío: ${formatMoney(order.deliveryFee)}` : null,
    `*Total: ${formatMoney(order.total)}*`,
    '',
    `Entrega: ${ORDER_MODES[order.mode]}`,
    order.address ? `Dirección: ${order.address}` : null,
    `Pago: ${PAYMENT_METHODS[order.payment]}${order.cashWith ? ` (paga con ${formatMoney(order.cashWith)})` : ''}`,
    `Cliente: ${order.name} — ${order.phone}`,
    order.notes ? `Comentarios: ${order.notes}` : null,
  ].filter((l) => l !== null)
  return `https://wa.me/${BUSINESS.whatsapp}?text=${encodeURIComponent(lines.join('\n'))}`
}
