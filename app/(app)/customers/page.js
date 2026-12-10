import Link from 'next/link';
import { sql } from '@/lib/db';
import { addCustomer } from '@/app/actions';
export default async function Customers() {
  const rows = await sql`select c.id, c.name, c.phone, count(r.id)::int held from customers c left join rentals r on r.customer_id=c.id and r.returned_on is null group by c.id order by c.name`;
  return <><h1>Customers</h1>
    <details className="card"><summary>Add customer</summary><form action={addCustomer}>
      <label>Name</label><input name="name" required />
      <label>Phone</label><input name="phone" type="tel" />
      <label>Address / notes</label><textarea name="address" rows="2" />
      <button>Save customer</button></form></details>
    {rows.length ? <div className="wrap"><table><thead><tr><th>Name</th><th>Phone</th><th>Cylinders held</th></tr></thead><tbody>
      {rows.map(c => <tr key={c.id}><td><Link href={'/customers/' + c.id}>{c.name}</Link></td><td>{c.phone}</td><td>{c.held}</td></tr>)}</tbody></table></div> : <p className="mute">No customers yet. Add your first one above.</p>}</>;
}
