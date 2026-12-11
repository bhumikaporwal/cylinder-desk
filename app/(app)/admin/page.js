import Search from '@/components/Search';
import Link from 'next/link';
import { sql } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { addUser, resetPassword, savePricing, addGasType, deleteGasType } from '@/app/actions';
export default async function Admin({ searchParams }) {
  await requireUser(true);
  const { e } = await searchParams;
  const users = await sql`select id, username, name, role from users order by id`;
  const gas = await sql`select * from gas_types order by id`;
  return <><h1>Admin</h1><p><Link href="/admin/logs">View activity log</Link></p>{e && <div className="err">{{ inuse: 'This gas type has cylinders. Remove or move them first.', last: 'Keep at least one gas type.' }[e] || 'That name or username already exists.'}</div>}
    <h2>Pricing (₹)</h2>
    {gas.map(g => <div key={g.id}><form action={savePricing} className="card"><input type="hidden" name="id" value={g.id} /><b>{g.name}</b>
      <div className="grid"><div><label>Gas charge (one time)</label><input name="gas_charge" type="number" step="any" min="0" defaultValue={g.gas_charge} /></div>
      <div><label>First period (days)</label><input name="first_period_days" type="number" min="1" defaultValue={g.first_period_days} /></div>
      <div><label>First period rent per day</label><input name="first_period_rent" type="number" step="any" min="0" defaultValue={g.first_period_rent} /></div>
      <div><label>Rent per day after</label><input name="daily_rate" type="number" step="any" min="0" defaultValue={g.daily_rate} /></div></div>
      <button>Save pricing</button></form>
      {gas.length > 1 && <form action={deleteGasType} style={{ textAlign: 'right' }}><input type="hidden" name="id" value={g.id} /><button className="sm" style={{ background: 'var(--warn)' }}>Delete {g.name}</button></form>}</div>)}
    <details className="card"><summary>Add gas type</summary><form action={addGasType}><label>Name</label><input name="name" required /><button>Add gas type</button></form></details>
    <h2>Users</h2>
    <Search placeholder="Search users" /><div className="wrap"><table><thead><tr><th>Name</th><th>Username</th><th>Role</th><th>New password</th></tr></thead><tbody>
      {users.map(u => <tr key={u.id}><td data-label="Name">{u.name}</td><td data-label="Username">{u.username}</td><td data-label="Role">{u.role}</td><td data-label="New password"><form action={resetPassword} style={{ display: 'flex', gap: '.4rem' }}><input type="hidden" name="id" value={u.id} /><input name="password" required minLength="4" style={{ width: 130 }} /><button className="sm">Set</button></form></td></tr>)}</tbody></table></div>
    <details className="card"><summary>Add user</summary><form action={addUser}>
      <label>Name</label><input name="name" required /><label>Username</label><input name="username" autoCapitalize="none" required />
      <label>Password</label><input name="password" required minLength="4" />
      <label>Role</label><select name="role"><option value="loader">Loader</option><option value="admin">Admin</option></select>
      <button>Add user</button></form></details></>;
}
