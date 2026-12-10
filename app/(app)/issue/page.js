import Link from 'next/link';
import { sql } from '@/lib/db';
import { issue } from '@/app/actions';
import { today } from '@/lib/util';
export default async function Issue({ searchParams }) {
  const { e } = await searchParams;
  const cyl = await sql`select id, serial from cylinders where status='filled' order by serial`;
  const cust = await sql`select id, name, phone from customers order by name`;
  return <><h1>Issue a cylinder</h1>
    {e && <div className="err">That cylinder is no longer available. Pick another.</div>}
    {!cyl.length && <p className="mute">No filled cylinders in stock. <Link href="/cylinders">Mark some as filled.</Link></p>}
    {!cust.length && <p className="mute">No customers yet. <Link href="/customers">Add a customer first.</Link></p>}
    <form action={issue} className="card">
      <label>Cylinder serial number</label><select name="cylinder" required>{cyl.map(c => <option key={c.id} value={c.id}>{c.serial}</option>)}</select>
      <label>Customer</label><select name="customer" required>{cust.map(c => <option key={c.id} value={c.id}>{c.name}{c.phone ? ' · ' + c.phone : ''}</option>)}</select>
      <label>Date</label><input type="date" name="date" defaultValue={today()} required />
      <button>Issue cylinder</button></form></>;
}
