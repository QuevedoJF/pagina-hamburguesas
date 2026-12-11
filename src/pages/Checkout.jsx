import React, { useEffect, useState } from 'react'
import { Truck, Store, Loader2, CheckCircle2, MessageCircle, ArrowLeft } from 'lucide-react'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import { api, MODE } from '../lib/backend'
import { BUSINESS_HOURS_TEXT, formatMoney, isOpenNow, isValidPhone, onlyDigits } from '../lib/format'
import { orderWhatsAppUrl } from '../lib/whatsapp'
import { navigate } from '../lib/router'
import { BUSINESS, ORDER_MODES, PAYMENT_METHODS } from '../config'

export default function Checkout() {
  const { lines, subtotal, clear, setOpen, preferredMode, setToast } = useCart()
  const { user, loading, openAuth } = useAuth()
  const [form, setForm] = useState({ name: '', phone: '', mode: preferredMode || 'domicilio', street: '', refs: '', payment: 'efectivo', cashWith: '', notes: '' })
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [done, setDone] = useState(null)

  useEffect(() => {
    if (user) setForm((f) => ({ ...f, name: f.name || user.name || '', phone: f.phone || user.phone || '' }))
  }, [user])

  useEffect(() => {
    if (!loading && !user && !done) openAuth('login')
  }, [loading, user, done, openAuth])

  const deliveryFee = form.mode === 'domicilio' ? BUSINESS.deliveryFee : 0
  const total = subtotal + deliveryFee
  const set = (k) => (e) => {
    const v = k === 'phone' ? onlyDigits(e.target.value).slice(0, 10) : e.target.value
    setForm((f) => ({ ...f, [k]: v }))
    if (errors[k]) setErrors((er) => ({ ...er, [k]: undefined }))
  }

  if (done) {
    const wa = orderWhatsAppUrl(done)
    return (
      <section className="pt-28 pb-24 container mx-auto px-4 sm:px-6 max-w-xl" data-testid="order-done">
        <div className="text-center">
          <CheckCircle2 className="w-20 h-20 text-green-500 mx-auto mb-4" />
          <h1 className="font-heading text-3xl font-bold text-accent-900 mb-2">¡Pedido {done.code} registrado!</h1>
          {MODE === 'local' ? (
            <p className="bg-accent-100 text-accent-900 rounded-xl px-4 py-3 mb-6 font-medium text-sm sm:text-base">
              Último paso: envíanos tu pedido por WhatsApp para confirmarlo y empezar a prepararlo.
            </p>
          ) : (
            <p className="text-accent-600 mb-6">Ya lo recibimos en cocina. Puedes seguir su estado en “Mis pedidos”.</p>
          )}
        </div>

        <div className="bg-white rounded-2xl p-5 sm:p-6 shadow mb-6 text-left" data-testid="order-summary">
          <h2 className="font-bold text-lg text-accent-900 mb-3">Resumen de tu pedido</h2>
          <ul className="space-y-2 text-sm border-b pb-3 mb-3">
            {done.items.map((item) => (
              <li key={item.id} className="flex justify-between gap-2">
                <span>
                  <strong>{item.qty} ×</strong> {item.name}
                  <span className="text-accent-500"> ({formatMoney(item.price)} c/u)</span>
                  {item.note && <span className="block text-xs text-accent-500">“{item.note}”</span>}
                </span>
                <span className="font-medium whitespace-nowrap">{formatMoney(item.lineTotal)}</span>
              </li>
            ))}
          </ul>
          <div className="space-y-1 text-sm border-b pb-3 mb-3">
            <div className="flex justify-between">
              <span className="text-accent-600">Subtotal</span>
              <span>{formatMoney(done.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-accent-600">Envío</span>
              <span>{done.deliveryFee ? formatMoney(done.deliveryFee) : 'Gratis'}</span>
            </div>
            <div className="flex justify-between text-lg font-bold text-accent-900 pt-1">
              <span>Total</span>
              <span>{formatMoney(done.total)}</span>
            </div>
          </div>
          <div className="text-sm text-accent-700 space-y-1">
            <p><strong>Entrega:</strong> {ORDER_MODES[done.mode]}</p>
            {done.address && <p><strong>Dirección:</strong> {done.address}</p>}
            <p>
              <strong>Pago:</strong> {PAYMENT_METHODS[done.payment]}
              {done.cashWith ? ` (pagas con ${formatMoney(done.cashWith)})` : ''}
            </p>
            {done.notes && <p><strong>Comentarios:</strong> {done.notes}</p>}
          </div>
        </div>

        <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 w-full bg-green-500 hover:bg-green-600 text-white font-bold py-4 rounded-full shadow-lg mb-3" data-testid="whatsapp-link">
          <MessageCircle className="w-5 h-5" /> {MODE === 'local' ? 'Enviar pedido por WhatsApp' : 'Escribirnos por WhatsApp'}
        </a>
        <button onClick={() => navigate('/pedidos')} className="btn-secondary w-full !py-3">Ver mis pedidos</button>
      </section>
    )
  }

  if (loading) {
    return (
      <section className="pt-28 pb-24 container mx-auto px-6 max-w-xl text-center" aria-busy="true">
        <Loader2 className="w-10 h-10 text-primary-500 animate-spin mx-auto mb-3" />
        <p className="text-accent-600 font-medium">Preparando tu pedido…</p>
      </section>
    )
  }

  if (!user) {
    return (
      <section className="pt-28 pb-24 container mx-auto px-6 text-center">
        <h1 className="font-heading text-3xl font-bold mb-4">Inicia sesión para continuar</h1>
        <button className="btn-primary" onClick={() => openAuth('login')}>Iniciar sesión o registrarme</button>
      </section>
    )
  }

  if (!lines.length) {
    return (
      <section className="pt-28 pb-24 container mx-auto px-6 text-center">
        <h1 className="font-heading text-3xl font-bold mb-4">Tu carrito está vacío</h1>
        <button className="btn-primary" onClick={() => navigate('/')}>Ver menú</button>
      </section>
    )
  }

  const validate = () => {
    const e = {}
    if (form.name.trim().length < 2) e.name = 'Escribe tu nombre.'
    if (!isValidPhone(form.phone)) e.phone = 'Teléfono de 10 dígitos.'
    if (form.mode === 'domicilio' && form.street.trim().length < 8) e.street = 'Escribe calle, número y colonia.'
    if (form.payment === 'efectivo' && form.cashWith && Number(form.cashWith) < total) e.cashWith = `Debe ser al menos ${formatMoney(total)}.`
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const submit = async (ev) => {
    ev.preventDefault()
    setError(null)
    if (!isOpenNow()) return setError(`Estamos cerrados en este momento. Horario: ${BUSINESS_HOURS_TEXT}.`)
    if (!validate()) return
    setBusy(true)
    try {
      const order = await api.placeOrder(user, {
        items: lines.map((l) => ({ id: l.id, qty: l.qty, note: l.note })),
        mode: form.mode,
        address: form.mode === 'domicilio' ? [form.street.trim(), form.refs.trim() && `Ref: ${form.refs.trim()}`].filter(Boolean).join('. ') : null,
        payment: form.payment,
        cashWith: form.payment === 'efectivo' && form.cashWith ? Number(form.cashWith) : null,
        notes: form.notes.trim(),
        name: form.name.trim(),
        phone: form.phone,
      })
      clear()
      setToast(null)
      setDone(order)
      window.scrollTo({ top: 0 })
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const input = (k) =>
    `mt-1 w-full border rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-primary-300 ${errors[k] ? 'border-warm-500' : 'border-accent-200'}`
  const Err = ({ k }) => (errors[k] ? <span className="text-xs text-warm-600 mt-1 block">{errors[k]}</span> : null)

  return (
    <section className="pt-24 pb-24 bg-primary-50 min-h-screen">
      <div className="container mx-auto px-4 sm:px-6 max-w-5xl">
        <button onClick={() => navigate('/')} className="flex items-center gap-2 text-accent-700 mb-4 hover:text-primary-600">
          <ArrowLeft className="w-4 h-4" /> Seguir comprando
        </button>
        <h1 className="font-heading text-3xl md:text-4xl font-bold text-accent-900 mb-8">Finalizar pedido</h1>

        <form onSubmit={submit} noValidate className="grid lg:grid-cols-5 gap-8">
          <div className="lg:col-span-3 space-y-6">
            <fieldset className="bg-white rounded-2xl p-6 shadow">
              <legend className="sr-only">¿Cómo lo quieres?</legend>
              <h2 className="font-bold text-lg text-accent-900 mb-3">¿Cómo lo quieres?</h2>
              <div className="grid grid-cols-2 gap-3">
                {[
                  ['domicilio', 'A domicilio', Truck, `+${formatMoney(BUSINESS.deliveryFee)}`],
                  ['recoger', 'Para llevar', Store, 'Sin costo'],
                ].map(([v, l, Icon, sub]) => (
                  <label key={v} className={`cursor-pointer rounded-xl border-2 p-4 flex flex-col items-center gap-1 transition ${form.mode === v ? 'border-primary-500 bg-primary-50' : 'border-accent-100'}`}>
                    <input type="radio" name="mode" value={v} checked={form.mode === v} onChange={set('mode')} className="sr-only" />
                    <Icon className="w-7 h-7 text-primary-600" />
                    <span className="font-bold">{l}</span>
                    <span className="text-xs text-accent-600">{sub}</span>
                  </label>
                ))}
              </div>
              {form.mode === 'recoger' && <p className="text-sm text-accent-600 mt-3">Recoges en: {BUSINESS.address}</p>}
            </fieldset>

            <fieldset className="bg-white rounded-2xl p-6 shadow space-y-4">
              <legend className="sr-only">Tus datos</legend>
              <h2 className="font-bold text-lg text-accent-900">Tus datos</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <label className="block">
                  <span className="text-sm font-medium">Nombre</span>
                  <input name="name" autoComplete="name" className={input('name')} value={form.name} onChange={set('name')} />
                  <Err k="name" />
                </label>
                <label className="block">
                  <span className="text-sm font-medium">Teléfono</span>
                  <input name="phone" type="tel" inputMode="numeric" autoComplete="tel-national" className={input('phone')} value={form.phone} onChange={set('phone')} />
                  <Err k="phone" />
                </label>
              </div>
              {form.mode === 'domicilio' && (
                <>
                  <label className="block">
                    <span className="text-sm font-medium">Dirección de entrega</span>
                    <input name="street" autoComplete="street-address" placeholder="Calle, número, colonia" className={input('street')} value={form.street} onChange={set('street')} />
                    <Err k="street" />
                  </label>
                  <label className="block">
                    <span className="text-sm font-medium">Referencias (opcional)</span>
                    <input name="refs" placeholder="Casa azul, frente a la tienda…" className={input('refs')} value={form.refs} onChange={set('refs')} />
                  </label>
                </>
              )}
            </fieldset>

            <fieldset className="bg-white rounded-2xl p-6 shadow space-y-3">
              <legend className="sr-only">Pago</legend>
              <h2 className="font-bold text-lg text-accent-900">Pago</h2>
              {Object.entries(PAYMENT_METHODS).map(([v, l]) => (
                <label key={v} className={`flex items-center gap-3 rounded-xl border-2 px-4 py-3 cursor-pointer ${form.payment === v ? 'border-primary-500 bg-primary-50' : 'border-accent-100'}`}>
                  <input type="radio" name="payment" value={v} checked={form.payment === v} onChange={set('payment')} className="accent-primary-500" />
                  <span className="font-medium">{l}</span>
                </label>
              ))}
              {form.payment === 'efectivo' && (
                <label className="block">
                  <span className="text-sm font-medium">¿Con cuánto pagas? (para llevar cambio, opcional)</span>
                  <input name="cashWith" type="number" min="0" step="10" className={input('cashWith')} value={form.cashWith} onChange={set('cashWith')} />
                  <Err k="cashWith" />
                </label>
              )}
              {form.payment === 'transferencia' && (
                <p className="text-sm text-accent-600">Te enviaremos los datos bancarios por WhatsApp al confirmar.</p>
              )}
            </fieldset>

            <label className="block bg-white rounded-2xl p-6 shadow">
              <span className="font-bold text-lg text-accent-900">Comentarios (opcional)</span>
              <textarea name="notes" rows={3} maxLength={300} className={input('notes')} value={form.notes} onChange={set('notes')} />
            </label>
          </div>

          <aside className="lg:col-span-2">
            <div className="bg-white rounded-2xl p-6 shadow lg:sticky lg:top-24">
              <div className="flex justify-between items-center mb-4">
                <h2 className="font-bold text-lg">Resumen</h2>
                <button type="button" onClick={() => setOpen(true)} className="text-sm text-primary-600 font-medium">Editar</button>
              </div>
              <ul className="space-y-2 mb-4">
                {lines.map((l) => (
                  <li key={l.id} className="flex justify-between text-sm gap-2">
                    <span>
                      {l.qty} × {l.product.name}
                      {l.note && <span className="block text-xs text-accent-500">“{l.note}”</span>}
                    </span>
                    <span className="font-medium whitespace-nowrap">{formatMoney(l.lineTotal)}</span>
                  </li>
                ))}
              </ul>
              <div className="border-t pt-3 space-y-1 text-sm">
                <div className="flex justify-between"><span>Subtotal</span><span>{formatMoney(subtotal)}</span></div>
                <div className="flex justify-between"><span>Envío</span><span>{deliveryFee ? formatMoney(deliveryFee) : 'Gratis'}</span></div>
                <div className="flex justify-between text-xl font-bold pt-2"><span>Total</span><span data-testid="checkout-total">{formatMoney(total)}</span></div>
              </div>
              {error && <p role="alert" className="mt-4 text-sm bg-warm-50 text-warm-700 rounded-lg px-3 py-2">{error}</p>}
              <button type="submit" disabled={busy} className="btn-primary w-full !py-4 mt-5 flex items-center justify-center gap-2 disabled:opacity-60" data-testid="place-order">
                {busy && <Loader2 className="w-5 h-5 animate-spin" />} Confirmar pedido
              </button>
              <p className="text-xs text-accent-500 mt-3 text-center">Pagas al recibir o recoger tu pedido.</p>
            </div>
          </aside>
        </form>
      </div>
    </section>
  )
}
