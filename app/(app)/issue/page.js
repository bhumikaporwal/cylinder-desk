import { sql } from '@/lib/db';
import { issue } from '@/app/actions';
import { today } from '@/lib/util';
const ERR = {
  missing: 'Enter a cylinder serial number and a customer.',
  busy: 'That cylinder is not in stock as filled (it is out or empty). Pick another serial.',
  dup: 'More than one customer has that name. Pick the right one from the list, which shows the phone number.',
};
export default async function Issue({ searchParams }) {
  const { e } = await searchParams;
  const cyl = await sql`select serial from cylinders where status='filled' order by serial`;
  const cust = await sql`select name, phone from customers order by name`;
  const gas = await sql`select id, name from gas_types order by id`;
  return <><h1>Issue a cylinder</h1>
    {e && <div className="err">{ERR[e] || 'Could not issue that cylinder.'}</div>}
    <form action={issue} className="card">
      <label>Cylinder serial number</label>
      <input name="serial" list="serials" placeholder="Pick from stock or type a new serial" autoComplete="off" required />
      <datalist id="serials">{cyl.map(c => <option key={c.serial} value={c.serial} />)}</datalist>
      <p className="mute" style={{ margin: '.2rem 0 0', fontSize: '.85rem' }}>{cyl.length} filled in stock. A new serial is added as a filled cylinder.</p>
      {gas.length > 1 && <><label>Gas (used only for a new cylinder)</label><select name="gas">{gas.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}</select></>}
      <label>Customer</label>
      <input name="customer" list="customers" placeholder="Pick a customer or type a new name" autoComplete="off" required />
      <datalist id="customers">{cust.map((c, i) => <option key={i} value={c.phone ? c.name + ' \u00b7 ' + c.phone : c.name} />)}</datalist>
      <label>Phone (for a new customer)</label>
      <input name="phone" type="tel" placeholder="Leave empty for an existing customer" />
      <label>Date</label><input type="date" name="date" defaultValue={today()} required />
      <button>Issue cylinder</button></form></>;
}
