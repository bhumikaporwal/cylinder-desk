import Search from '@/components/Search';
import Link from 'next/link';
import { sql } from '@/lib/db';
import { fmt, daysBetween, today } from '@/lib/util';
export default async function Dashboard() {
  const [c] = await sql`select count(*) filter (where status='out') out, count(*) filter (where status='filled') filled, count(*) filter (where status='empty') empty from cylinders`;
  const rows = await sql`select r.id, r.issued_on::text issued_on, cy.serial, cu.id cid, cu.name from rentals r join cylinders cy on cy.id=r.cylinder_id join customers cu on cu.id=r.customer_id where r.returned_on is null order by r.issued_on`;
  const t = today();
  return <><h1>Dashboard</h1>
    <div className="stats"><div className="stat out"><b>{c.out}</b><span>Given out</span></div><div className="stat"><b>{c.filled}</b><span>Filled in stock</span></div><div className="stat"><b>{c.empty}</b><span>Empty</span></div></div>
    <h2>Active cylinders</h2>
    {rows.length ? <><Search placeholder="Search serial or customer" /><div className="wrap"><table><thead><tr><th>Serial</th><th>Customer</th><th>Since</th><th>Days</th><th></th></tr></thead><tbody>
      {rows.map(r => <tr key={r.id}><td data-label="Serial">{r.serial}</td><td data-label="Customer"><Link href={'/customers/' + r.cid}>{r.name}</Link></td><td data-label="Since">{fmt(r.issued_on)}</td><td data-label="Days">{daysBetween(r.issued_on, t)}</td><td data-label=""><Link className="btn sm" href={'/return/' + r.id}>Return</Link></td></tr>)}
    </tbody></table></div></> : <p className="mute">No cylinders are out right now.</p>}</>;
}
