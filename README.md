# Torti-Sandwich · Pedidos en línea

Sitio en React + Vite + Tailwind con registro de usuarios, carrito, checkout, historial de pedidos y panel de cocina.

## Qué incluye

- **Menú con precios** y botón *Agregar* (cantidades, indicaciones por producto: "sin cebolla", etc.).
- **Carrito** lateral que se guarda en el navegador.
- **Registro / inicio de sesión** (nombre, correo, teléfono, contraseña) con **límite de 5 intentos**, **bloqueo temporal progresivo** (5 → 10 → 15 min) y **CAPTCHA obligatorio después de 5 intentos** (CAPTCHA visual integrado en `<canvas>` por defecto o Cloudflare Turnstile con `VITE_TURNSTILE_SITE_KEY`).
- **Checkout**: a domicilio (+$25) o para llevar, dirección y referencias, pago en efectivo (con cálculo de cambio), transferencia o tarjeta al entregar, comentarios. Valida datos y horario (8:00 a.m. a 2:00 a.m.).
- **Confirmación por WhatsApp**: el pedido completo se envía con un toque al WhatsApp del negocio.
- **Mis pedidos**: historial, estado y "Volver a pedir".
- **Panel de pedidos** (`/#/admin`, solo admins, requiere Supabase): pedidos en tiempo casi real (cada 15 s), aviso sonoro de nuevo pedido, cambio de estado, ventas del día.

## Dos modos de funcionamiento

| | Modo local (sin configurar) | Modo Supabase (recomendado) |
|---|---|---|
| Cuentas | Se guardan en el navegador del cliente | Cuentas reales en la nube |
| Pedidos | Llegan al negocio por WhatsApp | Se guardan en la base de datos + WhatsApp opcional |
| Panel de cocina | No disponible | Sí |
| Precios | Del archivo `src/data/menu.js` | Validados en el servidor (tabla `products`) |

### Activar Supabase (10 minutos, gratis)

1. Crea un proyecto en https://supabase.com.
2. *SQL Editor* → pega `supabase/schema.sql` → **Run**.
3. *Project Settings → API*: copia `Project URL` y `anon public key`.
4. En Vercel → tu proyecto → *Settings → Environment Variables* agrega
   `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`, y vuelve a desplegar.
5. Regístrate en la página con el correo del negocio y en el SQL Editor ejecuta:
   ```sql
   update public.profiles set is_admin = true
   where id = (select id from auth.users where email = 'TU_CORREO');
   ```
6. (Opcional) *Authentication → Providers → Email*: desactiva "Confirm email" si no quieres que los clientes confirmen su correo.
7. (Opcional, recomendado para producción) *Authentication → Attack Protection*: activa **Captcha protection** con **Cloudflare Turnstile** y agrega `VITE_TURNSTILE_SITE_KEY` a tus variables de entorno.

## Ajustes rápidos

- Precios y productos: `src/data/menu.js` (y la tabla `products` si usas Supabase).
- WhatsApp, costo de envío, horario y límites de seguridad del login: `src/config.js` (el envío y horario también están en `place_order` de `schema.sql`).

## Desarrollo

```bash
npm install
npm run dev      # http://localhost:5173
npm run build
```
