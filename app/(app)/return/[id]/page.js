import Link from 'next/link';
import { notFound } from 'next/navigation';
import { sql } from '@/lib/db';
import { giveBack, editRental } from '@/app/actions';
import { cost, fmt, inr, today } from '@/lib/util';
const ERR = {
  dates: 'The return date cannot be before the issue date.',
  nocyl: 'No cylinder with that serial number. Add it first, then edit this issue.',
  busy: 'That cylinder is not in stock as filled. Pick another serial.',
};
export default async function Return({ params, searchParams }) {
  const { id } = await params;
  const { e } = await searchParams;
  const [r] = await sql`select r.id, r.customer_id, r.issued_on::text issued_on, r.returned_on::text returned_on, r.days, r.gas_charge, r.rent, r.total, cy.serial, cu.id cid, cu.name, g.name gas, g.gas_charge g_gas, g.first_period_days, g.first_period_rent, g.daily_rate from rentals r join cylinders cy on cy.id=r.cylinder_id join customers cu on cu.id=r.customer_id join gas_types g on g.id=cy.gas_type_id where r.id=${+id}`;
  if (!r) notFound();
  const done = !!r.returned_on;
  const k = done ? { days: r.days, gas: r.gas_charge, rent: r.rent, total: r.total } : cost({ ...r, gas_charge: r.g_gas }, r.issued_on, today());
  const cust = await sql`select id, name, phone from customers order by name`;
  const stock = done ? [] : await sql`select serial from cylinders where status='filled' order by serial`;
  return <><h1>{done ? 'Returned' : 'Return cylinder'} {r.serial}</h1>
    {e && <div className="err">{ERR[e] || 'Could not save the change.'}</div>}
    <div className="card"><p style={{ margin: 0 }}><Link href={'/customers/' + r.cid}>{r.name}</Link> · {r.gas} · issued {fmt(r.issued_on)}{done && <> · returned {fmt(r.returned_on)}</>}</p></div>
    <div className="wrap bill"><table><tbody>
      <tr><td>Days (issue day counts)</td><td>{k.days}</td></tr>
      <tr><td>Gas charge (one time)</td><td>{inr(k.gas)}</td></tr>
      <tr><td>Rent</td><td>{inr(k.rent)}</td></tr>
      <tr className="total"><td>{done ? 'Total' : 'Total if returned today'}</td><td>{inr(k.total)}</td></tr></tbody></table></div>
    {done ? <p><Link className="btn" href="/">Back to dashboard</Link></p> :
      <form action={giveBack} className="card"><input type="hidden" name="id" value={r.id} />
        <label>Return date</label><input type="date" name="date" defaultValue={today()} min={r.issued_on} required />
        <button>Mark as returned</button></form>}
    <details className="card"><summary>Edit this issue</summary>
      <form action={editRental}><input type="hidden" name="id" value={r.id} />
        {!done && <><label>Cylinder serial number</label><input name="serial" list="stock" defaultValue={r.serial} autoComplete="off" required />
          <datalist id="stock">{stock.map(s => <option key={s.serial} value={s.serial} />)}</datalist></>}
        <label>Customer</label><select name="customer" defaultValue={r.customer_id} required>{cust.map(c => <option key={c.id} value={c.id}>{c.name}{c.phone ? ' · ' + c.phone : ''}</option>)}</select>
        <label>Issue date</label><input type="date" name="date" defaultValue={r.issued_on} required />
        {done && <><label>Return date</label><input type="date" name="returned" defaultValue={r.returned_on} required />
          <p className="mute" style={{ fontSize: '.85rem' }}>The cost is recalculated with the current pricing.</p></>}
        <button>Save changes</button></form></details></>;
}
