import Link from 'next/link';
import { notFound } from 'next/navigation';
import { sql } from '@/lib/db';
import { fmt, daysBetween, inr, today } from '@/lib/util';
export default async function Customer({ params }) {
  const { id } = await params;
  const [c] = await sql`select * from customers where id=${+id}`;
  if (!c) notFound();
  const rows = await sql`select r.id, r.issued_on::text issued_on, r.returned_on::text returned_on, r.total, cy.serial from rentals r join cylinders cy on cy.id=r.cylinder_id where r.customer_id=${c.id} order by r.issued_on desc, r.id desc`;
  const active = rows.filter(r => !r.returned_on), past = rows.filter(r => r.returned_on), t = today();
  return <><h1>{c.name}</h1>
    <div className="card"><div>{c.phone || 'No phone'}</div><div className="mute">{c.address}</div></div>
    <h2>Holding {active.length} cylinder{active.length === 1 ? '' : 's'}</h2>
    {active.length ? <div className="wrap"><table><thead><tr><th>Serial</th><th>Since</th><th>Days</th><th></th></tr></thead><tbody>
      {active.map(r => <tr key={r.id}><td>{r.serial}</td><td>{fmt(r.issued_on)}</td><td>{daysBetween(r.issued_on, t)}</td><td><Link className="btn sm" href={'/return/' + r.id}>Return</Link></td></tr>)}</tbody></table></div> : <p className="mute">Nothing out with this customer.</p>}
    <p><Link className="btn" href="/issue">Issue a cylinder</Link></p>
    {past.length > 0 && <><h2>Past rentals</h2><div className="wrap"><table><thead><tr><th>Serial</th><th>Issued</th><th>Returned</th><th>Cost</th></tr></thead><tbody>
      {past.map(r => <tr key={r.id}><td><Link href={'/return/' + r.id}>{r.serial}</Link></td><td>{fmt(r.issued_on)}</td><td>{fmt(r.returned_on)}</td><td>{inr(r.total)}</td></tr>)}</tbody></table></div></>}</>;
}
