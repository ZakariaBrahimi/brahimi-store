create table if not exists orders (
  id uuid primary key,                         -- made in the browser, so a retry cannot order twice
  number integer generated always as identity (start with 101) unique,
  created_at timestamptz not null default now(),
  status text not null default 'new' check (status in ('new', 'confirmed', 'shipped', 'delivered', 'cancelled')),
  model text not null,
  type text not null,
  color text not null,
  wilaya text not null,
  mode text not null check (mode in ('home', 'desk')),
  address text not null default '',
  name text not null,
  phone text not null,
  price integer not null,
  delivery integer not null
);
create index if not exists orders_created_at on orders (created_at desc);
create index if not exists orders_phone on orders (phone, created_at);
-- E-com Delivery
alter table orders
  add column if not exists place text not null default '',      -- commune (home) or office name (desk)
  add column if not exists desk text not null default '',       -- E-com office code
  add column if not exists tracking text,                       -- set once the parcel exists at E-com
  add column if not exists ecom_error text not null default '',
  add column if not exists ecom_try timestamptz,                -- a send is running
  add column if not exists ecom_tries integer not null default 0;
