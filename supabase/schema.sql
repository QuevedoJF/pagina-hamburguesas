-- Torti-Sandwich · esquema Supabase
-- Pégalo completo en Supabase > SQL Editor > New query > Run.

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

-- ============ PERFILES ============
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  phone text,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (new.id, new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'phone')
  on conflict (id) do nothing;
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
  with check (id = auth.uid() and is_admin = (select p.is_admin from public.profiles p where p.id = auth.uid()));

-- ============ PEDIDOS ============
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

alter table public.orders enable row level security;
drop policy if exists "ver mis pedidos" on public.orders;
create policy "ver mis pedidos" on public.orders for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists "admin actualiza" on public.orders;
create policy "admin actualiza" on public.orders for update using (public.is_admin()) with check (public.is_admin());
-- No hay política de INSERT: los pedidos solo se crean con place_order (precios calculados en el servidor).

-- ============ CREAR PEDIDO (valida precios, horario y datos) ============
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
  v_lines jsonb := '[]'::jsonb;
  v_subtotal numeric := 0;
  v_fee numeric := case when p_mode = 'domicilio' then 25 else 0 end; -- costo de envío
  v_hour int := extract(hour from (now() at time zone 'America/Mexico_City'));
  v_total numeric;
  v_cash_with numeric := null;
  v_code text;
  v_row public.orders;
begin
  if v_uid is null then raise exception 'Inicia sesión para hacer tu pedido.'; end if;
  if not (v_hour >= 8 or v_hour < 2) then raise exception 'Estamos cerrados en este momento. Horario: 8:00 a.m. a 2:00 a.m.'; end if;
  if length(coalesce(trim(p_name), '')) < 2 then raise exception 'Escribe tu nombre.'; end if;
  if p_mode not in ('domicilio', 'recoger') then raise exception 'Tipo de entrega no válido.'; end if;
  if p_payment not in ('efectivo', 'transferencia', 'tarjeta') then raise exception 'Método de pago no válido.'; end if;
  if p_mode = 'domicilio' and length(coalesce(trim(p_address), '')) < 8 then raise exception 'Falta la dirección de entrega.'; end if;
  if length(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g')) <> 10 then raise exception 'Teléfono no válido.'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then raise exception 'Tu carrito está vacío.'; end if;
  if jsonb_array_length(p_items) > 30 then raise exception 'Demasiados productos en un pedido.'; end if;

  for v_item in select * from jsonb_array_elements(p_items) loop
    select * into v_prod from public.products where id = v_item ->> 'id' and active;
    if not found then raise exception 'Un producto de tu carrito ya no está disponible.'; end if;
    v_qty := greatest(1, least(20, coalesce((v_item ->> 'qty')::int, 1)));
    v_subtotal := v_subtotal + v_prod.price * v_qty;
    v_lines := v_lines || jsonb_build_object(
      'id', v_prod.id, 'name', v_prod.name, 'price', v_prod.price, 'qty', v_qty,
      'note', left(coalesce(v_item ->> 'note', ''), 140), 'lineTotal', v_prod.price * v_qty);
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
  values (v_code, v_uid,
          left(trim(p_name), 80), p_phone, p_mode,
          case when p_mode = 'domicilio' then left(trim(p_address), 300) end,
          p_payment, v_cash_with, left(coalesce(p_notes, ''), 300),
          v_lines, v_subtotal, v_fee, v_total)
  returning * into v_row;
  return v_row;
end $$;

revoke all on function public.place_order(jsonb, text, text, text, numeric, text, text, text) from public, anon;
grant execute on function public.place_order(jsonb, text, text, text, numeric, text, text, text) to authenticated;

-- ============ HACER ADMIN A UNA CUENTA ============
-- Después de registrarte en la página con el correo del negocio, ejecuta:
-- update public.profiles set is_admin = true where id = (select id from auth.users where email = 'TU_CORREO@ejemplo.com');
