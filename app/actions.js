'use server';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import bcrypt from 'bcryptjs';
import { sql, init } from '@/lib/db';
import { createSession, requireUser } from '@/lib/auth';
import { cost } from '@/lib/util';
import { log } from '@/lib/log';

export async function login(fd) {
  await init();
  const [u] = await sql`select * from users where lower(username)=lower(${String(fd.get('username')).trim()})`;
  if (!u || !bcrypt.compareSync(String(fd.get('password')), u.password_hash)) { await log(null, 'Failed login', 'Username: ' + String(fd.get('username')).trim()); redirect('/login?e=1'); }
  await createSession(u.id);
  await log(u, 'Login');
  redirect('/');
}
export async function logout() { (await cookies()).delete('session'); redirect('/login'); }

export async function addCustomer(fd) {
  const u = await requireUser();
  const [c] = await sql`insert into customers(name,phone,address) values(${fd.get('name')},${fd.get('phone')},${fd.get('address')}) returning id`;
  await log(u, 'Customer added', fd.get('name'));
  redirect('/customers/' + c.id);
}
export async function issue(fd) {
  const u = await requireUser();
  const cyl = +fd.get('cylinder'), cust = +fd.get('customer');
  const ok = await sql`update cylinders set status='out' where id=${cyl} and status='filled' returning id`;
  if (!ok.length) redirect('/issue?e=1');
  await sql`insert into rentals(cylinder_id,customer_id,issued_on,issued_by) values(${cyl},${cust},${fd.get('date')},${u.id})`;
  const [i] = await sql`select (select serial from cylinders where id=${cyl}) s, (select name from customers where id=${cust}) n`;
  await log(u, 'Cylinder issued', `${i.s} to ${i.n} on ${fd.get('date')}`);
  redirect('/customers/' + cust);
}
export async function giveBack(fd) {
  const u = await requireUser(), id = +fd.get('id');
  const [r] = await sql`select r.cylinder_id, r.issued_on::text issued_on, g.gas_charge, g.first_period_days, g.first_period_rent, g.daily_rate from rentals r join cylinders c on c.id=r.cylinder_id join gas_types g on g.id=c.gas_type_id where r.id=${id} and r.returned_on is null`;
  if (!r) redirect('/');
  const k = cost(r, r.issued_on, fd.get('date'));
  await sql`update rentals set returned_on=${fd.get('date')}, returned_by=${u.id}, days=${k.days}, gas_charge=${k.gas}, rent=${k.rent}, total=${k.total} where id=${id}`;
  await sql`update cylinders set status='empty' where id=${r.cylinder_id}`;
  const [i] = await sql`select (select serial from cylinders where id=${r.cylinder_id}) s, (select name from customers cu join rentals rr on rr.customer_id=cu.id where rr.id=${id}) n`;
  await log(u, 'Cylinder returned', `${i.s} from ${i.n}, ${k.days} days, total Rs ${k.total}`);
  redirect('/return/' + id);
}
export async function markFilled(fd) {
  const u = await requireUser();
  const f = await sql`update cylinders set status='filled' where id=${+fd.get('id')} and status='empty' returning serial`;
  if (f.length) await log(u, 'Cylinder marked filled', f[0].serial);
  redirect('/cylinders');
}
export async function addCylinder(fd) {
  const u = await requireUser(true);
  try { await sql`insert into cylinders(serial,gas_type_id,size) values(${String(fd.get('serial')).trim()},${+fd.get('gas')},${fd.get('size') || 'Standard'})`; }
  catch { redirect('/cylinders?e=1'); }
  await log(u, 'Cylinder added', String(fd.get('serial')).trim());
  redirect('/cylinders');
}
export async function addUser(fd) {
  const u = await requireUser(true);
  try { await sql`insert into users(username,name,password_hash,role) values(${String(fd.get('username')).trim()},${fd.get('name')},${bcrypt.hashSync(String(fd.get('password')), 8)},${fd.get('role')})`; }
  catch { redirect('/admin?e=1'); }
  await log(u, 'User added', `${String(fd.get('username')).trim()} (${fd.get('role')})`);
  redirect('/admin');
}
export async function resetPassword(fd) {
  const u = await requireUser(true);
  await sql`update users set password_hash=${bcrypt.hashSync(String(fd.get('password')), 8)} where id=${+fd.get('id')}`;
  const [t] = await sql`select username from users where id=${+fd.get('id')}`;
  await log(u, 'Password reset', t?.username);
  redirect('/admin');
}
export async function savePricing(fd) {
  const u = await requireUser(true);
  await sql`update gas_types set gas_charge=${+fd.get('gas_charge')}, first_period_days=${+fd.get('first_period_days')}, first_period_rent=${+fd.get('first_period_rent')}, daily_rate=${+fd.get('daily_rate')} where id=${+fd.get('id')}`;
  await log(u, 'Pricing changed', `gas ${fd.get('gas_charge')}, first ${fd.get('first_period_days')} days at ${fd.get('first_period_rent')}/day, then ${fd.get('daily_rate')}/day`);
  redirect('/admin');
}
export async function addGasType(fd) {
  const u = await requireUser(true);
  try { await sql`insert into gas_types(name) values(${String(fd.get('name')).trim()})`; } catch { redirect('/admin?e=1'); }
  await log(u, 'Gas type added', String(fd.get('name')).trim());
  redirect('/admin');
}
