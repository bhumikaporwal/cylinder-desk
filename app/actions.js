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
  const serial = String(fd.get('serial') || '').trim(), name = String(fd.get('customer') || '').trim(), phone = String(fd.get('phone') || '').trim();
  if (!serial || !name) redirect('/issue?e=missing');
  // Customer: match an existing one by name or "name · phone"; otherwise create below.
  const found = await sql`select id from customers where lower(name)=lower(${name}) or lower(name || case when coalesce(phone,'')<>'' then ' · ' || phone else '' end)=lower(${name})`;
  if (found.length > 1) redirect('/issue?e=dup');
  // Cylinder: use an existing filled one, or add a new filled one on the spot.
  const [cy] = await sql`select id from cylinders where lower(serial)=lower(${serial})`;
  let cylId;
  if (cy) {
    const ok = await sql`update cylinders set status='out' where id=${cy.id} and status='filled' returning id`;
    if (!ok.length) redirect('/issue?e=busy');
    cylId = cy.id;
  } else {
    const gasId = +fd.get('gas') || (await sql`select id from gas_types order by id limit 1`)[0]?.id;
    [{ id: cylId }] = await sql`insert into cylinders(serial,gas_type_id,size,status) values(${serial},${gasId},'Standard','out') returning id`;
  }
  const custId = found.length ? found[0].id : (await sql`insert into customers(name,phone) values(${name},${phone}) returning id`)[0].id;
  await sql`insert into rentals(cylinder_id,customer_id,issued_on,issued_by) values(${cylId},${custId},${fd.get('date')},${u.id})`;
  redirect('/customers/' + custId);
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
  try { await sql`insert into cylinders(serial,gas_type_id,size,status) values(${String(fd.get('serial')).trim()},${+fd.get('gas')},${fd.get('size') || 'Standard'},${fd.get('status') === 'empty' ? 'empty' : 'filled'})`; }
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

export async function updateCustomer(fd) {
  await requireUser();
  const id = +fd.get('id');
  await sql`update customers set name=${String(fd.get('name')).trim()}, phone=${fd.get('phone')}, address=${fd.get('address')} where id=${id}`;
  redirect('/customers/' + id);
}
export async function deleteCustomer(fd) {
  await requireUser(true);
  const id = +fd.get('id');
  const [{ n }] = await sql`select count(*)::int n from rentals where customer_id=${id} and returned_on is null`;
  if (n) redirect('/customers/' + id + '?e=1');
  await sql`delete from rentals where customer_id=${id}`;
  await sql`delete from customers where id=${id}`;
  redirect('/customers');
}

export async function deleteGasType(fd) {
  await requireUser(true);
  const id = +fd.get('id');
  const [{ used }] = await sql`select count(*)::int used from cylinders where gas_type_id=${id}`;
  if (used) redirect('/admin?e=inuse');
  const [{ total }] = await sql`select count(*)::int total from gas_types`;
  if (total <= 1) redirect('/admin?e=last');
  await sql`delete from gas_types where id=${id}`;
  redirect('/admin');
}

export async function editRental(fd) {
  await requireUser();
  const id = +fd.get('id'), back = '/return/' + id;
  const [r] = await sql`select r.cylinder_id, r.returned_on, c.serial, g.gas_charge, g.first_period_days, g.first_period_rent, g.daily_rate from rentals r join cylinders c on c.id=r.cylinder_id join gas_types g on g.id=c.gas_type_id where r.id=${id}`;
  if (!r) redirect('/');
  const issued = String(fd.get('date')), ret = r.returned_on ? String(fd.get('returned')) : null;
  if (ret && ret < issued) redirect(back + '?e=dates');
  let cylId = r.cylinder_id;
  if (!r.returned_on) {
    const serial = String(fd.get('serial') || '').trim();
    if (serial && serial.toLowerCase() !== r.serial.toLowerCase()) {
      const [n] = await sql`select id from cylinders where lower(serial)=lower(${serial})`;
      if (!n) redirect(back + '?e=nocyl');
      const ok = await sql`update cylinders set status='out' where id=${n.id} and status='filled' returning id`;
      if (!ok.length) redirect(back + '?e=busy');
      await sql`update cylinders set status='filled' where id=${r.cylinder_id}`;
      cylId = n.id;
    }
  }
  await sql`update rentals set customer_id=${+fd.get('customer')}, issued_on=${issued}, cylinder_id=${cylId} where id=${id}`;
  if (ret) {
    const k = cost(r, issued, ret);
    await sql`update rentals set returned_on=${ret}, days=${k.days}, gas_charge=${k.gas}, rent=${k.rent}, total=${k.total} where id=${id}`;
  }
  redirect(back);
}
export async function deleteCylinder(fd) {
  await requireUser(true);
  const id = +fd.get('id');
  const [c] = await sql`select status from cylinders where id=${id}`;
  if (!c) redirect('/cylinders');
  if (c.status === 'out') redirect('/cylinders?e=out');
  await sql`delete from rentals where cylinder_id=${id}`;
  await sql`delete from cylinders where id=${id}`;
  redirect('/cylinders');
}
