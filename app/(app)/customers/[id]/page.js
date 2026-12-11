import Link from 'next/link';
import { notFound } from 'next/navigation';
import { sql } from '@/lib/db';
import { fmt, daysBetween, inr, today } from '@/lib/util';
import { getUser } from '@/lib/auth';
import { updateCustomer, deleteCustomer } from '@/app/actions';
export default async function Customer({ params, searchParams }) {
  const { id } = await params;
  const { e } = await searchParams, me = await getUser();
  const [c] = await sql`select * from customers where id=${+id}`;
  if (!c) notFound();
  const rows = await sql`select r.id, r.issued_on::text issued_on, r.returned_on::text returned_on, r.total, cy.serial from rentals r join cylinders cy on cy.id=r.cylinder_id where r.customer_id=${c.id} order by r.issued_on desc, r.id desc`;
  const active = rows.filter(r => !r.returned_on), past = rows.filter(r => r.returned_on), t = today();
  return <><h1>{c.name}</h1>
    {e && <div className="err">This customer still has cylinders out. Return them before deleting.</div>}
    <div className="card"><div>{c.phone || 'No phone'}</div><div className="mute">{c.address}</div></div>
    <details className="card"><summary>Edit customer</summary><form action={updateCustomer}><input type="hidden" name="id" value={c.id} />
      <label>Name</label><input name="name" defaultValue={c.name} required />
      <label>Phone</label><input name="phone" type="tel" defaultValue={c.phone || ''} />
      <label>Address / notes</label><textarea name="address" rows="2" defaultValue={c.address || ''} />
      <button>Save changes</button></form></details>
    <h2>Holding {active.length} cylinder{active.length === 1 ? '' : 's'}</h2>
    {active.length ? <div className="wrap"><table><thead><tr><th>Serial</th><th>Since</th><th>Days</th><th></th></tr></thead><tbody>
      {active.map(r => <tr key={r.id}><td data-label="Serial">{r.serial}</td><td data-label="Since">{fmt(r.issued_on)}</td><td data-label="Days">{daysBetween(r.issued_on, t)}</td><td data-label=""><Link className="btn sm" href={'/return/' + r.id}>Return</Link></td></tr>)}</tbody></table></div> : <p className="mute">Nothing out with this customer.</p>}
    <p><Link className="btn" href="/issue">Issue a cylinder</Link></p>
    {past.length > 0 && <><h2>Past rentals</h2><div className="wrap"><table><thead><tr><th>Serial</th><th>Issued</th><th>Returned</th><th>Cost</th></tr></thead><tbody>
      {past.map(r => <tr key={r.id}><td data-label="Serial"><Link href={'/return/' + r.id}>{r.serial}</Link></td><td data-label="Issued">{fmt(r.issued_on)}</td><td data-label="Returned">{fmt(r.returned_on)}</td><td data-label="Cost">{inr(r.total)}</td></tr>)}</tbody></table></div></>}{me.role === 'admin' && <details className="card"><summary>Delete customer</summary><form action={deleteCustomer}><input type="hidden" name="id" value={c.id} />
      <p className="mute">This removes the customer and their past rental records. It cannot be undone.</p><button style={{ background: 'var(--warn)' }}>Delete {c.name}</button></form></details>}</>;
}
