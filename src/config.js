// Configuración del negocio: edita aquí teléfono, costo de envío y horario.
export const BUSINESS = {
  name: 'Torti-Sandwich',
  // Número de WhatsApp que recibe los pedidos (código de país 52 + 10 dígitos)
  whatsapp: '523314433867',
  phoneDisplay: '33 1443 3867',
  phoneTel: '+523314433867',
  address: 'C. del Báltico 111, Nueva Villa de los Trabajadores, 86108 Villahermosa, Tabasco',
  deliveryFee: 25, // MXN, solo pedidos a domicilio
  timezone: 'America/Mexico_City',
  openHour: 8, // abre 8:00 a.m.
  closeHour: 2, // cierra 2:00 a.m. (del día siguiente)
}

export const ORDER_STATUS = {
  recibido: { label: 'Recibido', color: 'bg-blue-100 text-blue-800' },
  preparando: { label: 'Preparando', color: 'bg-amber-100 text-amber-800' },
  en_camino: { label: 'En camino', color: 'bg-purple-100 text-purple-800' },
  listo: { label: 'Listo para recoger', color: 'bg-teal-100 text-teal-800' },
  entregado: { label: 'Entregado', color: 'bg-green-100 text-green-800' },
  cancelado: { label: 'Cancelado', color: 'bg-red-100 text-red-800' },
}

export const PAYMENT_METHODS = {
  efectivo: 'Efectivo',
  transferencia: 'Transferencia',
  tarjeta: 'Tarjeta (terminal al entregar)',
}

export const ORDER_MODES = {
  domicilio: 'A domicilio',
  recoger: 'Para llevar (recoger en tienda)',
}

// Seguridad del inicio de sesión (límite de intentos, bloqueo temporal y CAPTCHA)
export const AUTH_SECURITY = {
  maxAttempts: 5, // intentos fallidos antes de bloqueo temporal
  captchaAfterAttempts: 5, // exigir CAPTCHA a partir de este número de fallos
  lockoutSeconds: 300, // 5 minutos en el primer bloqueo (escala x2 hasta maxLockoutSeconds)
  maxLockoutSeconds: 900, // 15 minutos máximo
  attemptWindowMinutes: 30, // ventana de expiración de fallos antiguos
}
