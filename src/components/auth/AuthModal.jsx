import React, { useCallback, useEffect, useState } from 'react'
import { X, Eye, EyeOff, Loader2, Lock, ShieldAlert } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { isValidEmail, isValidPhone, onlyDigits } from '../../lib/format'
import { formatCountdown, getLoginStatus, hasTurnstile } from '../../lib/loginGuard'
import LoginCaptcha from './LoginCaptcha'

const Field = ({ label, hint, error, ...props }) => (
  <label className="block">
    <span className="text-sm font-medium text-accent-800">{label}</span>
    <input
      {...props}
      className={`mt-1 w-full border rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-primary-300 disabled:bg-accent-50 disabled:text-accent-500 ${
        error ? 'border-warm-500' : 'border-accent-200'
      }`}
    />
    {hint && !error && <span className="text-xs text-accent-500 mt-1 block">{hint}</span>}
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
  const [guard, setGuard] = useState(() => getLoginStatus(''))
  const [captcha, setCaptcha] = useState({ challengeId: null, answer: '', token: '' })
  const [captchaResetKey, setCaptchaResetKey] = useState(0)

  const refreshGuard = useCallback((emailValue) => {
    setGuard(getLoginStatus(emailValue))
  }, [])

  useEffect(() => {
    setErrors({})
    setMsg(null)
  }, [modal])

  useEffect(() => {
    if (modal === 'login') {
      refreshGuard(form.email)
    }
  }, [modal, form.email, refreshGuard])

  // Actualiza cuenta regresiva del bloqueo temporal cada segundo
  useEffect(() => {
    if (modal !== 'login' || !guard.locked) return
    const timer = setInterval(() => {
      const next = getLoginStatus(form.email)
      setGuard(next)
      if (!next.locked) {
        setMsg(null)
        setCaptchaResetKey((k) => k + 1)
      }
    }, 1000)
    return () => clearInterval(timer)
  }, [modal, guard.locked, form.email])

  useEffect(() => {
    if (!modal) return
    const onKey = (e) => e.key === 'Escape' && closeAuth()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [modal, closeAuth])

  const handleCaptchaChange = useCallback((nextCaptcha) => {
    setCaptcha(nextCaptcha)
    setErrors((er) => (er.captcha ? { ...er, captcha: undefined } : er))
  }, [])

  if (!modal) return null
  const isReg = modal === 'register'
  const isLocked = !isReg && guard.locked
  const needsCaptcha = !isReg && !guard.locked && guard.captchaRequired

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
    if (needsCaptcha) {
      if (hasTurnstile && !captcha.token) {
        e.captcha = 'Completa la verificación de seguridad.'
      } else if (!hasTurnstile && (captcha.answer || '').trim().length < 6) {
        e.captcha = 'Escribe los 6 caracteres del código CAPTCHA.'
      }
    }
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const submit = async (ev) => {
    ev.preventDefault()
    setMsg(null)
    if (isLocked) return
    if (!validate()) return
    setBusy(true)
    try {
      if (isReg) {
        const res = await signUp(form)
        if (res.needsConfirmation)
          setMsg({ ok: true, text: 'Cuenta creada. Revisa tu correo para confirmarla y luego inicia sesión.' })
        setForm((f) => ({ ...f, password: '' }))
      } else {
        await signIn({ ...form, captcha: needsCaptcha ? captcha : null })
        setForm((f) => ({ ...f, password: '' }))
        setCaptcha({ challengeId: null, answer: '', token: '' })
      }
    } catch (err) {
      const nextStatus = getLoginStatus(form.email)
      setGuard(nextStatus)
      setMsg({ ok: false, text: err.message })
      if (err.code === 'CAPTCHA_INVALID' || err.code === 'CAPTCHA_REQUIRED') {
        setErrors((er) => ({ ...er, captcha: err.message }))
        setCaptchaResetKey((k) => k + 1)
      } else {
        setForm((f) => ({ ...f, password: '' }))
        if (nextStatus.captchaRequired && !nextStatus.locked) {
          setCaptchaResetKey((k) => k + 1)
        }
      }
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
            {isReg
              ? 'Regístrate para hacer pedidos y ver su estado. Iniciarás sesión con tu correo.'
              : 'Inicia sesión con tu correo electrónico para hacer tu pedido.'}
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

        {isLocked && (
          <div
            role="alert"
            data-testid="login-lockout"
            className="mb-4 rounded-2xl border border-warm-200 bg-warm-50 p-4 text-warm-800 flex items-start gap-3"
          >
            <Lock className="w-5 h-5 shrink-0 mt-0.5 text-warm-600" />
            <div className="text-sm">
              <p className="font-bold">Inicio de sesión bloqueado temporalmente</p>
              <p className="mt-0.5">
                Superaste el límite de {guard.maxAttempts} intentos fallidos. Podrás intentar nuevamente en{' '}
                <strong className="font-mono" data-testid="lockout-timer">
                  {formatCountdown(guard.remainingMs)}
                </strong>{' '}
                con verificación CAPTCHA.
              </p>
            </div>
          </div>
        )}

        {!isReg && !isLocked && guard.cycleAttempts > 0 && (
          <div className="mb-4 rounded-xl bg-accent-50 border border-accent-200 px-3.5 py-2.5 text-xs text-accent-800 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0 text-primary-600" />
            <span>
              Intentos fallidos: <strong>{guard.cycleAttempts}/{guard.maxAttempts}</strong>. Al llegar a{' '}
              {guard.maxAttempts} se activará un bloqueo temporal y verificación CAPTCHA.
            </span>
          </div>
        )}

        <form onSubmit={submit} className="space-y-4" noValidate>
          {isReg && (
            <Field
              label="Nombre completo"
              hint="Lo usaremos para saludarte y en tus pedidos."
              autoComplete="name"
              value={form.name}
              onChange={set('name')}
              error={errors.name}
            />
          )}
          <Field
            label="Correo electrónico"
            hint={isReg ? 'Usarás este correo para iniciar sesión.' : undefined}
            type="email"
            placeholder="tu@correo.com"
            autoComplete="email"
            disabled={isLocked}
            value={form.email}
            onChange={set('email')}
            error={errors.email}
          />
          {isReg && (
            <Field label="Teléfono (WhatsApp)" type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="10 dígitos" value={form.phone} onChange={set('phone')} error={errors.phone} />
          )}
          <div className="relative">
            <Field
              label="Contraseña"
              type={show ? 'text' : 'password'}
              autoComplete={isReg ? 'new-password' : 'current-password'}
              disabled={isLocked}
              value={form.password}
              onChange={set('password')}
              error={errors.password}
            />
            <button
              type="button"
              onClick={() => setShow((s) => !s)}
              disabled={isLocked}
              className="absolute right-3 top-9 p-1 text-accent-500 disabled:opacity-40"
              aria-label={show ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            >
              {show ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
          </div>

          {needsCaptcha && (
            <LoginCaptcha
              value={captcha}
              onChange={handleCaptchaChange}
              resetKey={captchaResetKey}
              error={errors.captcha}
              disabled={busy}
            />
          )}

          {msg && !isLocked && (
            <p role="alert" className={`text-sm rounded-lg px-3 py-2 ${msg.ok ? 'bg-green-50 text-green-800' : 'bg-warm-50 text-warm-700'}`}>
              {msg.text}
            </p>
          )}

          <button
            type="submit"
            disabled={busy || isLocked}
            className="btn-primary w-full !py-3 flex items-center justify-center gap-2 disabled:opacity-60 disabled:hover:scale-100"
          >
            {busy && <Loader2 className="w-5 h-5 animate-spin" />}
            {isReg
              ? 'Crear cuenta'
              : isLocked
                ? `Bloqueado (${formatCountdown(guard.remainingMs)})`
                : 'Entrar'}
          </button>
        </form>
      </div>
    </div>
  )
}
