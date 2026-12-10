import Link from 'next/link';
import { notFound } from 'next/navigation';
import { sql } from '@/lib/db';
import { giveBack } from '@/app/actions';
import { cost, fmt, inr, today } from '@/lib/util';
export default async function Return({ params }) {
  const { id } = await params;
  const [r] = await sql`select r.id, r.issued_on::text issued_on, r.returned_on::text returned_on, r.days, r.gas_charge, r.rent, r.total, cy.serial, cu.id cid, cu.name, g.name gas, g.gas_charge g_gas, g.first_period_days, g.first_period_rent, g.daily_rate from rentals r join cylinders cy on cy.id=r.cylinder_id join customers cu on cu.id=r.customer_id join gas_types g on g.id=cy.gas_type_id where r.id=${+id}`;
  if (!r) notFound();
  const done = !!r.returned_on;
  const k = done ? { days: r.days, gas: r.gas_charge, rent: r.rent, total: r.total } : cost({ ...r, gas_charge: r.g_gas }, r.issued_on, today());
  return <><h1>{done ? 'Returned' : 'Return cylinder'} {r.serial}</h1>
    <div className="card"><p style={{ margin: 0 }}><Link href={'/customers/' + r.cid}>{r.name}</Link> · {r.gas} · issued {fmt(r.issued_on)}{done && <> · returned {fmt(r.returned_on)}</>}</p></div>
    <div className="wrap bill"><table><tbody>
      <tr><td>Days (issue day counts)</td><td>{k.days}</td></tr>
      <tr><td>Gas charge (one time)</td><td>{inr(k.gas)}</td></tr>
      <tr><td>Rent</td><td>{inr(k.rent)}</td></tr>
      <tr className="total"><td>{done ? 'Total' : 'Total if returned today'}</td><td>{inr(k.total)}</td></tr></tbody></table></div>
    {done ? <p><Link className="btn" href="/">Back to dashboard</Link></p> :
      <form action={giveBack} className="card"><input type="hidden" name="id" value={r.id} />
        <label>Return date</label><input type="date" name="date" defaultValue={today()} min={r.issued_on} required />
        <button>Mark as returned</button></form>}</>;
}
