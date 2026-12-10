import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { sql, init } from './db';
const key = () => new TextEncoder().encode(process.env.AUTH_SECRET || 'dev-secret-change-me');
export async function createSession(id) {
  const t = await new SignJWT({ id }).setProtectedHeader({ alg: 'HS256' }).setExpirationTime('30d').sign(key());
  (await cookies()).set('session', t, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 2592000 });
}
export async function getUser() {
  const t = (await cookies()).get('session')?.value;
  if (!t) return null;
  try {
    const { payload } = await jwtVerify(t, key());
    await init();
    return (await sql`select id,username,name,role from users where id=${payload.id}`)[0] || null;
  } catch { return null; }
}
export async function requireUser(admin = false) {
  const u = await getUser();
  if (!u) redirect('/login');
  if (admin && u.role !== 'admin') redirect('/');
  return u;
}
