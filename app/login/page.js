import { login } from '@/app/actions';
export default async function Login({ searchParams }) {
  const { e } = await searchParams;
  return <div className="login"><h1>Cylinder Desk</h1>
    {e && <div className="err">Wrong username or password.</div>}
    <form action={login} className="card">
      <label>Username</label><input name="username" autoCapitalize="none" required autoFocus />
      <label>Password</label><input name="password" type="password" required />
      <button>Log in</button></form></div>;
}
