import { neon } from '@neondatabase/serverless';
import bcrypt from 'bcryptjs';
let client;
export const sql = (...a) => (client ??= neon(process.env.DATABASE_URL))(...a);
let ready;
export const init = () => (ready ??= (async () => {
  await sql`create table if not exists users(id serial primary key, username text unique not null, name text not null, password_hash text not null, role text not null default 'loader')`;
  await sql`create table if not exists gas_types(id serial primary key, name text unique not null, gas_charge numeric not null default 0, first_period_days int not null default 30, first_period_rent numeric not null default 1, daily_rate numeric not null default 3)`;
  await sql`create table if not exists customers(id serial primary key, name text not null, phone text, address text)`;
  await sql`create table if not exists cylinders(id serial primary key, serial text unique not null, gas_type_id int references gas_types(id), size text not null default 'Standard', status text not null default 'filled')`;
  await sql`create table if not exists rentals(id serial primary key, cylinder_id int references cylinders(id), customer_id int references customers(id), issued_on date not null, issued_by int references users(id), returned_on date, returned_by int references users(id), days int, gas_charge numeric, rent numeric, total numeric)`;
  await sql`create table if not exists logs(id serial primary key, at timestamptz not null default now(), user_id int, username text, action text not null, details text)`;
  await sql`insert into gas_types(name,gas_charge) values('Oxygen Industrial',560) on conflict do nothing`;
  const [{ n }] = await sql`select count(*)::int n from users`;
  if (!n) await sql`insert into users(username,name,password_hash,role) values(${process.env.ADMIN_USERNAME || 'admin'},'Admin',${bcrypt.hashSync(process.env.ADMIN_PASSWORD || 'admin123', 8)},'admin')`;
})());
