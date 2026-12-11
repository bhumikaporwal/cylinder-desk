import Search from '@/components/Search';
import { sql } from '@/lib/db';
import { getUser } from '@/lib/auth';
import ConfirmButton from '@/components/ConfirmButton';
import { addCylinder, markFilled, deleteCylinder } from '@/app/actions';
export default async function Cylinders({ searchParams }) {
  const { e } = await searchParams, u = await getUser();
  const rows = await sql`select c.id, c.serial, c.size, c.status, g.name gas from cylinders c join gas_types g on g.id=c.gas_type_id order by c.serial`;
  const gas = u.role === 'admin' ? await sql`select id, name from gas_types order by name` : [];
  return <><h1>Cylinders</h1>
    {e && <div className="err">{e === 'out' ? 'This cylinder is with a customer. Return it before deleting.' : 'That serial number already exists.'}</div>}
    {u.role === 'admin' && <details className="card"><summary>Add cylinder</summary><form action={addCylinder}>
      <label>Serial number</label><input name="serial" required />
      <label>Gas</label><select name="gas">{gas.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}</select>
      <label>Size</label><input name="size" defaultValue="Standard" />
      <label>Status</label><select name="status"><option value="filled">Filled</option><option value="empty">Empty</option></select>
      <button>Add cylinder</button></form></details>}
    {rows.length ? <><Search placeholder="Search serial, gas or status" /><div className="wrap"><table><thead><tr><th>Serial</th><th>Gas</th><th>Size</th><th>Status</th><th></th></tr></thead><tbody>
      {rows.map(c => <tr key={c.id}><td data-label="Serial">{c.serial}</td><td data-label="Gas">{c.gas}</td><td data-label="Size">{c.size}</td><td data-label="Status"><span className={'tag ' + c.status}>{{ out: 'With customer', filled: 'Filled', empty: 'Empty' }[c.status]}</span></td>
        <td data-label=""><div className="acts">{c.status === 'empty' && <form action={markFilled}><input type="hidden" name="id" value={c.id} /><button className="sm">Mark filled</button></form>}
          {u.role === 'admin' && c.status !== 'out' && <form action={deleteCylinder}><input type="hidden" name="id" value={c.id} /><ConfirmButton className="sm" style={{ background: 'var(--warn)' }} message={`Delete cylinder ${c.serial}? Its past rental records are removed too.`}>Delete</ConfirmButton></form>}</div></td></tr>)}</tbody></table></div></> : <p className="mute">No cylinders yet.{u.role === 'admin' ? ' Add one above.' : ' Ask an admin to add them.'}</p>}</>;
}
