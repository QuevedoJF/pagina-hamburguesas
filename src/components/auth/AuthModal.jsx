import React, { useEffect, useState } from 'react'
import { X, Eye, EyeOff, Loader2 } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { isValidEmail, isValidPhone, onlyDigits } from '../../lib/format'

const Field = ({ label, error, ...props }) => (
  <label className="block">
    <span className="text-sm font-medium text-accent-800">{label}</span>
    <input
      {...props}
      className={`mt-1 w-full border rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-primary-300 ${
        error ? 'border-warm-500' : 'border-accent-200'
      }`}
    />
    {error && <span className="text-xs text-warm-600 mt-1 block">{error}</span>}
  </label>
)

export default function AuthModal() {
  const { modal, setModal, closeAuth, signIn, signUp } = useAuth()
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' })
  const [errors, setErrors] = useState({})
  const [msg, setMsg] = useState(null)
  const [busy, setBusy] = useState(false)
  const [show, setShow] = useState(false)

  useEffect(() => {
    setErrors({})
    setMsg(null)
  }, [modal])

  useEffect(() => {
    if (!modal) return
    const onKey = (e) => e.key === 'Escape' && closeAuth()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [modal, closeAuth])

  if (!modal) return null
  const isReg = modal === 'register'
  const set = (k) => (e) => {
    const v = k === 'phone' ? onlyDigits(e.target.value).slice(0, 10) : e.target.value
    setForm((f) => ({ ...f, [k]: v }))
    if (errors[k]) setErrors((er) => ({ ...er, [k]: undefined }))
  }

  const validate = () => {
    const e = {}
    if (isReg && form.name.trim().length < 2) e.name = 'Escribe tu nombre.'
    if (!isValidEmail(form.email)) e.email = 'Correo no válido.'
    if (isReg && !isValidPhone(form.phone)) e.phone = 'Teléfono de 10 dígitos.'
    if (form.password.length < 6) e.password = 'Mínimo 6 caracteres.'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const submit = async (ev) => {
    ev.preventDefault()
    setMsg(null)
    if (!validate()) return
    setBusy(true)
    try {
      if (isReg) {
        const res = await signUp(form)
        if (res.needsConfirmation)
          setMsg({ ok: true, text: 'Cuenta creada. Revisa tu correo para confirmarla y luego inicia sesión.' })
      } else {
        await signIn(form)
      }
      setForm((f) => ({ ...f, password: '' }))
    } catch (err) {
      setMsg({ ok: false, text: err.message })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={closeAuth} />
      <div role="dialog" aria-modal="true" aria-labelledby="auth-title" className="relative bg-white rounded-3xl shadow-2xl w-full max-w-md p-8 max-h-[95vh] overflow-y-auto">
        <button onClick={closeAuth} className="absolute top-4 right-4 p-2 rounded-full hover:bg-accent-50" aria-label="Cerrar">
          <X className="w-5 h-5" />
        </button>
        <div className="text-center mb-6">
          <span className="text-4xl">🥪</span>
          <h2 id="auth-title" className="font-heading text-2xl font-bold text-accent-900 mt-2">
            {isReg ? 'Crea tu cuenta' : 'Bienvenido de vuelta'}
          </h2>
          <p className="text-accent-600 text-sm">
            {isReg ? 'Regístrate para hacer pedidos y ver su estado.' : 'Inicia sesión para hacer tu pedido.'}
          </p>
        </div>

        <div className="grid grid-cols-2 bg-accent-50 rounded-full p-1 mb-6">
          {['login', 'register'].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setModal(m)}
              className={`py-2 rounded-full font-medium transition ${modal === m ? 'bg-white shadow text-accent-900' : 'text-accent-600'}`}
            >
              {m === 'login' ? 'Iniciar sesión' : 'Registrarme'}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="space-y-4" noValidate>
          {isReg && <Field label="Nombre completo" autoComplete="name" value={form.name} onChange={set('name')} error={errors.name} />}
          <Field label="Correo electrónico" type="email" autoComplete="email" value={form.email} onChange={set('email')} error={errors.email} />
          {isReg && (
            <Field label="Teléfono (WhatsApp)" type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="10 dígitos" value={form.phone} onChange={set('phone')} error={errors.phone} />
          )}
          <div className="relative">
            <Field
              label="Contraseña"
              type={show ? 'text' : 'password'}
              autoComplete={isReg ? 'new-password' : 'current-password'}
              value={form.password}
              onChange={set('password')}
              error={errors.password}
            />
            <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-3 top-9 p-1 text-accent-500" aria-label={show ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
              {show ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
          </div>

          {msg && (
            <p role="alert" className={`text-sm rounded-lg px-3 py-2 ${msg.ok ? 'bg-green-50 text-green-800' : 'bg-warm-50 text-warm-700'}`}>
              {msg.text}
            </p>
          )}

          <button type="submit" disabled={busy} className="btn-primary w-full !py-3 flex items-center justify-center gap-2 disabled:opacity-60 disabled:hover:scale-100">
            {busy && <Loader2 className="w-5 h-5 animate-spin" />}
            {isReg ? 'Crear cuenta' : 'Entrar'}
          </button>
        </form>
      </div>
    </div>
  )
}
