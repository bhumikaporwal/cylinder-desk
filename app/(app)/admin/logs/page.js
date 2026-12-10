import Link from 'next/link';
import { sql } from '@/lib/db';
import { requireUser } from '@/lib/auth';
const PAGE = 100;
export default async function Logs({ searchParams }) {
  await requireUser(true);
  const sp = await searchParams, p = Math.max(1, +sp.p || 1), who = sp.user || '';
  const users = await sql`select username from users order by username`;
  const rows = who
    ? await sql`select at, username, action, details from logs where username=${who} order by id desc limit ${PAGE + 1} offset ${(p - 1) * PAGE}`
    : await sql`select at, username, action, details from logs order by id desc limit ${PAGE + 1} offset ${(p - 1) * PAGE}`;
  const more = rows.length > PAGE, show = rows.slice(0, PAGE);
  const q = n => `/admin/logs?p=${n}${who ? '&user=' + encodeURIComponent(who) : ''}`;
  const when = d => new Date(d).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true });
  return <><h1>Activity log</h1>
    <form className="card" style={{ display: 'flex', gap: '.6rem', alignItems: 'end' }}><div style={{ flex: 1 }}><label>Filter by user</label>
      <select name="user" defaultValue={who}><option value="">Everyone</option>{users.map(u => <option key={u.username}>{u.username}</option>)}</select></div><button>Filter</button></form>
    {show.length ? <div className="wrap"><table><thead><tr><th>When (IST)</th><th>User</th><th>Action</th><th>Details</th></tr></thead><tbody>
      {show.map((r, i) => <tr key={i}><td>{when(r.at)}</td><td>{r.username || '-'}</td><td>{r.action}</td><td>{r.details}</td></tr>)}</tbody></table></div> : <p className="mute">Nothing logged yet.</p>}
    <p>{p > 1 && <Link href={q(p - 1)}>Newer</Link>}{p > 1 && more && ' · '}{more && <Link href={q(p + 1)}>Older</Link>}</p>
    <p><Link href="/admin">Back to admin</Link></p></>;
}
