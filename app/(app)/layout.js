import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { logout } from '@/app/actions';
export default async function Layout({ children }) {
  const u = await requireUser();
  return <><header><b>Cylinder Desk</b>
    <nav><Link href="/">Dashboard</Link><Link href="/issue">Issue</Link><Link href="/customers">Customers</Link><Link href="/cylinders">Cylinders</Link>{u.role === 'admin' && <Link href="/admin">Admin</Link>}</nav>
    <form action={logout}><span>{u.name}</span><button className="ghost">Log out</button></form></header>
    <main>{children}</main></>;
}
