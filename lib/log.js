import { sql } from './db';
// Never let logging break the real action.
export async function log(u, action, details = '') {
  try { await sql`insert into logs(user_id,username,action,details) values(${u?.id ?? null},${u?.username ?? null},${action},${details})`; } catch {}
}
