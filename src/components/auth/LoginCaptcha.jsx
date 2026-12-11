import React, { useCallback, useEffect, useRef, useState } from 'react'
import { RefreshCw, ShieldCheck } from 'lucide-react'
import { createLocalCaptcha, hasTurnstile, TURNSTILE_SITE_KEY } from '../../lib/loginGuard'

const CHAR_COLORS = ['#7c2d12', '#9a3412', '#78350f', '#991b1b', '#c2410c']

function drawCaptchaCanvas(canvas, code) {
  if (!canvas || !code) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const { width, height } = canvas
  ctx.clearRect(0, 0, width, height)

  // Fondo con gradiente suave
  const grad = ctx.createLinearGradient(0, 0, width, height)
  grad.addColorStop(0, '#fff7ed')
  grad.addColorStop(1, '#fed7aa')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, width, height)

  // Puntos de ruido
  for (let i = 0; i < 45; i++) {
    ctx.fillStyle = `rgba(124, 45, 18, ${0.12 + Math.random() * 0.2})`
    ctx.beginPath()
    ctx.arc(Math.random() * width, Math.random() * height, 1 + Math.random() * 1.5, 0, Math.PI * 2)
    ctx.fill()
  }

  // Líneas de interferencia
  for (let i = 0; i < 5; i++) {
    ctx.strokeStyle = `rgba(234, 88, 12, ${0.22 + Math.random() * 0.25})`
    ctx.lineWidth = 1.2 + Math.random() * 1.2
    ctx.beginPath()
    ctx.moveTo(Math.random() * 30, Math.random() * height)
    ctx.bezierCurveTo(
      width * 0.33,
      Math.random() * height,
      width * 0.66,
      Math.random() * height,
      width - Math.random() * 30,
      Math.random() * height
    )
    ctx.stroke()
  }

  // Caracteres con rotación y posición variable
  const step = (width - 28) / code.length
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'center'

  for (let i = 0; i < code.length; i++) {
    const ch = code[i]
    const x = 14 + step * i + step / 2 + (Math.random() * 4 - 2)
    const y = height / 2 + (Math.random() * 12 - 6)
    const angle = (Math.random() * 0.72) - 0.36
    const fontSize = 25 + Math.floor(Math.random() * 6)

    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    ctx.font = `bold ${fontSize}px Georgia, serif`
    ctx.fillStyle = CHAR_COLORS[i % CHAR_COLORS.length]
    ctx.fillText(ch, 0, 0)
    ctx.restore()
  }
}

function TurnstileCaptcha({ onChange, resetKey, error }) {
  const containerRef = useRef(null)
  const widgetIdRef = useRef(null)

  useEffect(() => {
    let active = true

    const renderWidget = () => {
      if (!active || !containerRef.current || !window.turnstile) return
      if (widgetIdRef.current !== null) {
        window.turnstile.remove(widgetIdRef.current)
        widgetIdRef.current = null
      }
      widgetIdRef.current = window.turnstile.render(containerRef.current, {
        sitekey: TURNSTILE_SITE_KEY,
        theme: 'light',
        callback: (token) => onChange({ token, challengeId: null, answer: '' }),
        'expired-callback': () => onChange({ token: '', challengeId: null, answer: '' }),
        'error-callback': () => onChange({ token: '', challengeId: null, answer: '' }),
      })
    }

    if (window.turnstile) {
      renderWidget()
    } else {
      let script = document.querySelector('script[data-turnstile="true"]')
      if (!script) {
        script = document.createElement('script')
        script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
        script.async = true
        script.defer = true
        script.dataset.turnstile = 'true'
        document.head.appendChild(script)
      }
      script.addEventListener('load', renderWidget)
      return () => {
        active = false
        script.removeEventListener('load', renderWidget)
      }
    }

    return () => {
      active = false
      if (widgetIdRef.current !== null && window.turnstile) {
        window.turnstile.remove(widgetIdRef.current)
        widgetIdRef.current = null
      }
    }
  }, [onChange])

  useEffect(() => {
    if (resetKey > 0 && widgetIdRef.current !== null && window.turnstile) {
      window.turnstile.reset(widgetIdRef.current)
      onChange({ token: '', challengeId: null, answer: '' })
    }
  }, [resetKey, onChange])

  return (
    <div className="rounded-2xl border border-accent-200 bg-primary-50/50 p-4 space-y-2" data-testid="captcha-box">
      <div className="flex items-center gap-2 text-sm font-semibold text-accent-900">
        <ShieldCheck className="w-4 h-4 text-primary-600" />
        <span>Verificación de seguridad</span>
      </div>
      <div ref={containerRef} className="min-h-[65px] flex items-center justify-center" />
      {error && <span className="text-xs text-warm-600 block">{error}</span>}
    </div>
  )
}

export default function LoginCaptcha({ value, onChange, resetKey = 0, error, disabled = false }) {
  const canvasRef = useRef(null)
  const [challenge, setChallenge] = useState(() => (hasTurnstile ? null : createLocalCaptcha()))

  const regenerate = useCallback(() => {
    if (hasTurnstile) return
    const next = createLocalCaptcha()
    setChallenge(next)
    onChange({ challengeId: next.id, answer: '', token: '' })
  }, [onChange])

  useEffect(() => {
    if (hasTurnstile || !challenge) return
    drawCaptchaCanvas(canvasRef.current, challenge.code)
  }, [challenge])

  useEffect(() => {
    if (hasTurnstile) return
    if (resetKey === 0 && challenge) {
      onChange({ challengeId: challenge.id, answer: '', token: '' })
      return
    }
    if (resetKey > 0) regenerate()
  }, [resetKey]) // eslint-disable-line react-hooks/exhaustive-deps

  if (hasTurnstile) {
    return <TurnstileCaptcha onChange={onChange} resetKey={resetKey} error={error} />
  }

  return (
    <div className="rounded-2xl border border-accent-200 bg-primary-50/60 p-4 space-y-3" data-testid="captcha-box">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-accent-900 whitespace-nowrap">
          <ShieldCheck className="w-4 h-4 shrink-0 text-primary-600" />
          Verificación CAPTCHA
        </span>
        <button
          type="button"
          onClick={regenerate}
          disabled={disabled}
          className="inline-flex items-center gap-1 text-xs font-medium text-primary-700 hover:text-primary-800 px-2 py-1 rounded-lg hover:bg-primary-100 transition disabled:opacity-50 whitespace-nowrap shrink-0"
          aria-label="Generar nuevo código CAPTCHA"
        >
          <RefreshCw className="w-3.5 h-3.5 shrink-0" /> Nuevo código
        </button>
      </div>

      <div className="flex items-center justify-center bg-white rounded-xl p-2 border border-accent-100 select-none">
        <canvas
          ref={canvasRef}
          width={220}
          height={64}
          className="rounded-lg max-w-full"
          aria-label="Código CAPTCHA visual"
        />
      </div>

      <label className="block">
        <span className="text-xs font-medium text-accent-700">Escribe los 6 caracteres de la imagen</span>
        <input
          type="text"
          inputMode="text"
          autoComplete="off"
          spellCheck={false}
          maxLength={6}
          disabled={disabled}
          placeholder="Ej. A7K9P2"
          value={value?.answer || ''}
          onChange={(e) =>
            onChange({
              challengeId: challenge?.id || null,
              answer: e.target.value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 6),
              token: '',
            })
          }
          data-testid="captcha-input"
          className={`mt-1 w-full border rounded-xl px-4 py-2.5 tracking-widest font-mono uppercase bg-white focus:outline-none focus:ring-2 focus:ring-primary-300 ${
            error ? 'border-warm-500' : 'border-accent-200'
          }`}
        />
        {error && <span className="text-xs text-warm-600 mt-1 block">{error}</span>}
      </label>
    </div>
  )
}
