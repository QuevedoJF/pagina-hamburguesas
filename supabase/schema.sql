-- Torti-Sandwich · esquema Supabase
-- Pégalo completo en Supabase > SQL Editor > New query > Run.
-- Idempotente: puedes volver a ejecutarlo para migrar una base ya existente sin perder datos.

-- ============ UTILIDADES DE SANITIZACIÓN ============
create or replace function public.clean_text(p_input text, p_max_len int default 300)
returns text language sql immutable as $$
  select left(
    regexp_replace(
      trim(regexp_replace(coalesce(p_input, ''), E'[\\x00-\\x1F\\x7F]', ' ', 'g')),
      '\s+',
      ' ',
      'g'
    ),
    greatest(0, p_max_len)
  )
$$;

create or replace function public.request_ip()
returns text language plpgsql stable as $$
declare
  v_headers jsonb;
  v_xff text;
begin
  begin
    v_headers := coalesce(nullif(current_setting('request.headers', true), ''), '{}')::jsonb;
  exception when others then
    return 'unknown';
  end;
  v_xff := coalesce(v_headers ->> 'x-forwarded-for', v_headers ->> 'x-real-ip', v_headers ->> 'cf-connecting-ip', 'unknown');
  return left(trim(split_part(v_xff, ',', 1)), 64);
end $$;

-- ============ PRODUCTOS (precios oficiales) ============
create table if not exists public.products (
  id text primary key,
  name text not null,
  price numeric(10,2) not null check (price >= 0),
  active boolean not null default true
);

insert into public.products (id, name, price) values
  ('torta-pollo-empanizado', 'Torta de Pollo Empanizado', 75),
  ('especial-torti-sandwich', 'Especial Torti Sandwich', 95),
  ('hamburguesa-clasica', 'Hamburguesa Clásica', 85),
  ('hamburguesa-especial', 'Hamburguesa Especial', 120),
  ('papas-fritas', 'Papas Fritas', 45)
on conflict (id) do update set name = excluded.name, price = excluded.price;

alter table public.products enable row level security;
drop policy if exists "productos visibles" on public.products;
create policy "productos visibles" on public.products for select using (true);

-- ============ PERFILES (email único y normalizado a minúsculas) ============
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text,
  phone text,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.profiles add column if not exists email text;

update public.profiles p
set email = lower(trim(u.email))
from auth.users u
where p.id = u.id and (p.email is null or p.email <> lower(trim(u.email)));

alter table public.profiles drop constraint if exists profiles_email_normalized_chk;
alter table public.profiles
  add constraint profiles_email_normalized_chk
  check (email is null or email = lower(trim(email)));

create unique index if not exists profiles_email_unique_idx on public.profiles (email) where email is not null;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, phone)
  values (
    new.id,
    lower(trim(new.email)),
    public.clean_text(new.raw_user_meta_data ->> 'full_name', 80),
    left(regexp_replace(coalesce(new.raw_user_meta_data ->> 'phone', ''), '\D', '', 'g'), 10)
  )
  on conflict (id) do update
    set email = excluded.email,
        full_name = coalesce(public.profiles.full_name, excluded.full_name),
        phone = coalesce(public.profiles.phone, excluded.phone);
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false)
$$;

alter table public.profiles enable row level security;
drop policy if exists "ver mi perfil" on public.profiles;
create policy "ver mi perfil" on public.profiles for select using (id = auth.uid() or public.is_admin());
drop policy if exists "editar mi perfil" on public.profiles;
create policy "editar mi perfil" on public.profiles for update using (id = auth.uid())
  with check (
    id = auth.uid()
    and is_admin = (select p.is_admin from public.profiles p where p.id = auth.uid())
    and email is not distinct from (select p.email from public.profiles p where p.id = auth.uid())
  );

-- ============ LOGS DE AUDITORÍA Y ALERTAS ============
create table if not exists public.audit_logs (
  id bigint generated always as identity primary key,
  event_type text not null,
  severity text not null default 'info' check (severity in ('info', 'warning', 'error', 'critical')),
  user_id uuid references auth.users (id) on delete set null,
  email text,
  ip_address text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists audit_logs_created_idx on public.audit_logs (created_at desc);
create index if not exists audit_logs_severity_idx on public.audit_logs (severity, created_at desc);

alter table public.audit_logs enable row level security;
drop policy if exists "solo admin lee logs" on public.audit_logs;
create policy "solo admin lee logs" on public.audit_logs for select using (public.is_admin());
-- Sin políticas INSERT/UPDATE/DELETE directas: solo se escribe vía funciones security definer.

-- ============ RATE LIMITING EN SERVIDOR (máx. 20 peticiones/min por usuario y por IP) ============
create table if not exists public.rate_limits (
  bucket_key text primary key,
  window_start timestamptz not null default now(),
  hits int not null default 1
);

alter table public.rate_limits enable row level security;
-- Sin políticas públicas: solo accesible internamente por funciones security definer.

create or replace function public.hit_rate_bucket(p_key text, p_limit int, p_window_seconds int)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  v_now timestamptz := now();
  v_hits int;
begin
  insert into public.rate_limits (bucket_key, window_start, hits)
  values (p_key, v_now, 1)
  on conflict (bucket_key) do update
    set hits = case
          when public.rate_limits.window_start + make_interval(secs => p_window_seconds) <= v_now then 1
          else public.rate_limits.hits + 1
        end,
        window_start = case
          when public.rate_limits.window_start + make_interval(secs => p_window_seconds) <= v_now then v_now
          else public.rate_limits.window_start
        end
  returning hits into v_hits;

  return v_hits <= p_limit;
end $$;

create or replace function public.check_rate_limit(
  p_action text,
  p_limit int default 20,
  p_window_seconds int default 60
) returns void language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_ip text := public.request_ip();
  v_ok_user boolean := true;
  v_ok_ip boolean := true;
begin
  if v_uid is not null then
    v_ok_user := public.hit_rate_bucket('u:' || v_uid::text || ':' || p_action, p_limit, p_window_seconds);
  end if;
  if v_ip is not null and v_ip <> 'unknown' then
    v_ok_ip := public.hit_rate_bucket('ip:' || v_ip || ':' || p_action, p_limit, p_window_seconds);
  end if;

  if not v_ok_user or not v_ok_ip then
    insert into public.audit_logs (event_type, severity, user_id, ip_address, metadata)
    values (
      'rate_limit_exceeded',
      'warning',
      v_uid,
      v_ip,
      jsonb_build_object('action', p_action, 'limit', p_limit, 'window_seconds', p_window_seconds)
    );
    raise exception 'Demasiadas peticiones. Espera un minuto e inténtalo de nuevo.';
  end if;
end $$;

create or replace function public.log_audit_event(
  p_event text,
  p_severity text default 'info',
  p_email text default null,
  p_metadata jsonb default '{}'::jsonb
) returns void language plpgsql security definer set search_path = public as $$
declare
  v_event text := public.clean_text(p_event, 60);
  v_sev text := case when p_severity in ('info', 'warning', 'error', 'critical') then p_severity else 'info' end;
begin
  if v_event not in ('login_success', 'login_failed', 'login_locked', 'signup_success', 'app_error') then
    return;
  end if;
  perform public.check_rate_limit('audit_log', 20, 60);
  insert into public.audit_logs (event_type, severity, user_id, email, ip_address, metadata)
  values (
    v_event,
    v_sev,
    auth.uid(),
    nullif(lower(public.clean_text(p_email, 120)), ''),
    public.request_ip(),
    coalesce(p_metadata, '{}'::jsonb)
  );
end $$;

revoke all on function public.log_audit_event(text, text, text, jsonb) from public;
grant execute on function public.log_audit_event(text, text, text, jsonb) to anon, authenticated;

-- ============ CARRITO PERSISTENTE POR USUARIO ============
create table if not exists public.cart_items (
  user_id uuid not null references auth.users (id) on delete cascade,
  product_id text not null references public.products (id) on delete cascade,
  quantity int not null check (quantity between 1 and 20),
  note text not null default '',
  updated_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

alter table public.cart_items enable row level security;
drop policy if exists "gestionar mi carrito" on public.cart_items;
create policy "gestionar mi carrito" on public.cart_items
  for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- ============ PEDIDOS Y DETALLE DE PEDIDOS (orders + order_items) ============
create table if not exists public.orders (
  id bigint generated always as identity primary key,
  code text not null unique,
  user_id uuid not null references auth.users (id) on delete cascade,
  customer_name text not null,
  phone text not null,
  mode text not null check (mode in ('domicilio', 'recoger')),
  address text,
  payment text not null check (payment in ('efectivo', 'transferencia', 'tarjeta')),
  cash_with numeric(10,2),
  notes text,
  items jsonb not null,
  subtotal numeric(10,2) not null,
  delivery_fee numeric(10,2) not null default 0,
  total numeric(10,2) not null,
  status text not null default 'recibido'
    check (status in ('recibido', 'preparando', 'en_camino', 'listo', 'entregado', 'cancelado')),
  created_at timestamptz not null default now()
);
create index if not exists orders_user_idx on public.orders (user_id, created_at desc);
create index if not exists orders_created_idx on public.orders (created_at desc);

create table if not exists public.order_items (
  id bigint generated always as identity primary key,
  order_id bigint not null references public.orders (id) on delete cascade,
  product_id text not null references public.products (id),
  product_name text not null,
  quantity int not null check (quantity between 1 and 20),
  unit_price numeric(10,2) not null check (unit_price >= 0),
  line_total numeric(10,2) not null check (line_total >= 0),
  note text not null default ''
);
create index if not exists order_items_order_idx on public.order_items (order_id);

alter table public.orders enable row level security;
drop policy if exists "ver mis pedidos" on public.orders;
create policy "ver mis pedidos" on public.orders for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists "admin actualiza" on public.orders;
create policy "admin actualiza" on public.orders for update using (public.is_admin()) with check (public.is_admin());

alter table public.order_items enable row level security;
drop policy if exists "ver mis order_items" on public.order_items;
create policy "ver mis order_items" on public.order_items for select using (
  exists (
    select 1 from public.orders o
    where o.id = order_id and (o.user_id = auth.uid() or public.is_admin())
  )
);

-- Trigger de auditoría automática cuando cambia el estado de un pedido
create or replace function public.audit_order_status_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if old.status is distinct from new.status then
    insert into public.audit_logs (event_type, severity, user_id, ip_address, metadata)
    values (
      'order_status_changed',
      'info',
      auth.uid(),
      public.request_ip(),
      jsonb_build_object('order_id', new.id, 'code', new.code, 'from', old.status, 'to', new.status)
    );
  end if;
  return new;
end $$;

drop trigger if exists on_order_status_changed on public.orders;
create trigger on_order_status_changed after update on public.orders
  for each row execute function public.audit_order_status_change();

-- ============ CREAR PEDIDO (rate limit + sanitización + precios servidor + orders/order_items) ============
create or replace function public.place_order(
  p_items jsonb, p_mode text, p_address text, p_payment text, p_cash_with numeric,
  p_notes text, p_name text, p_phone text
) returns public.orders
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_item jsonb;
  v_prod public.products;
  v_qty int;
  v_note text;
  v_name text := public.clean_text(p_name, 80);
  v_phone text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  v_address text := public.clean_text(p_address, 300);
  v_notes text := public.clean_text(p_notes, 300);
  v_lines jsonb := '[]'::jsonb;
  v_subtotal numeric := 0;
  v_fee numeric := case when p_mode = 'domicilio' then 25 else 0 end;
  v_hour int := extract(hour from (now() at time zone 'America/Mexico_City'));
  v_total numeric;
  v_cash_with numeric := null;
  v_code text;
  v_row public.orders;
begin
  if v_uid is null then raise exception 'Inicia sesión para hacer tu pedido.'; end if;
  perform public.check_rate_limit('place_order', 20, 60);

  if not (v_hour >= 8 or v_hour < 2) then raise exception 'Estamos cerrados en este momento. Horario: 8:00 a.m. a 2:00 a.m.'; end if;
  if length(v_name) < 2 then raise exception 'Escribe tu nombre.'; end if;
  if p_mode not in ('domicilio', 'recoger') then raise exception 'Tipo de entrega no válido.'; end if;
  if p_payment not in ('efectivo', 'transferencia', 'tarjeta') then raise exception 'Método de pago no válido.'; end if;
  if p_mode = 'domicilio' and length(v_address) < 8 then raise exception 'Falta la dirección de entrega.'; end if;
  if length(v_phone) <> 10 then raise exception 'Teléfono no válido.'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then raise exception 'Tu carrito está vacío.'; end if;
  if jsonb_array_length(p_items) > 30 then raise exception 'Demasiados productos en un pedido.'; end if;

  for v_item in select * from jsonb_array_elements(p_items) loop
    select * into v_prod from public.products where id = v_item ->> 'id' and active;
    if not found then raise exception 'Un producto de tu carrito ya no está disponible.'; end if;
    v_qty := greatest(1, least(20, coalesce((v_item ->> 'qty')::int, 1)));
    v_note := public.clean_text(v_item ->> 'note', 140);
    v_subtotal := v_subtotal + v_prod.price * v_qty;
    v_lines := v_lines || jsonb_build_object(
      'id', v_prod.id, 'name', v_prod.name, 'price', v_prod.price, 'qty', v_qty,
      'note', v_note, 'lineTotal', v_prod.price * v_qty);
  end loop;

  v_total := v_subtotal + v_fee;
  if p_payment = 'efectivo' and p_cash_with is not null then
    if p_cash_with < v_total then
      raise exception 'El monto con el que pagas debe ser al menos el total del pedido.';
    end if;
    v_cash_with := p_cash_with;
  end if;

  loop
    v_code := 'TS-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6));
    exit when not exists (select 1 from public.orders where code = v_code);
  end loop;

  insert into public.orders (code, user_id, customer_name, phone, mode, address, payment, cash_with, notes,
                             items, subtotal, delivery_fee, total)
  values (v_code, v_uid, v_name, v_phone, p_mode,
          case when p_mode = 'domicilio' then v_address end,
          p_payment, v_cash_with, v_notes,
          v_lines, v_subtotal, v_fee, v_total)
  returning * into v_row;

  insert into public.order_items (order_id, product_id, product_name, quantity, unit_price, line_total, note)
  select
    v_row.id,
    x ->> 'id',
    x ->> 'name',
    (x ->> 'qty')::int,
    (x ->> 'price')::numeric,
    (x ->> 'lineTotal')::numeric,
    coalesce(x ->> 'note', '')
  from jsonb_array_elements(v_lines) as x;

  delete from public.cart_items where user_id = v_uid;

  insert into public.audit_logs (event_type, severity, user_id, ip_address, metadata)
  values ('order_created', 'info', v_uid, public.request_ip(), jsonb_build_object('order_id', v_row.id, 'code', v_row.code, 'total', v_row.total));

  return v_row;
end $$;

revoke all on function public.place_order(jsonb, text, text, text, numeric, text, text, text) from public, anon;
grant execute on function public.place_order(jsonb, text, text, text, numeric, text, text, text) to authenticated;

-- ============ ALERTAS POR CORREO ANTE ACTIVIDAD INUSUAL ============
-- En Supabase Dashboard > Database > Webhooks, crea un webhook sobre la tabla `public.audit_logs`
-- (evento INSERT) apuntando a una Edge Function (ej. con Resend) que envíe correo al admin
-- cuando `record.severity` sea 'warning' o 'critical' (rate_limit_exceeded, login_locked, etc.).

-- ============ HACER ADMIN A UNA CUENTA ============
-- update public.profiles set is_admin = true where email = lower(trim('TU_CORREO@ejemplo.com'));
