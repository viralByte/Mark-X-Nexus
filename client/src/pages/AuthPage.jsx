import { useState } from 'react';
import { useAuth } from '../auth.jsx';
import { ErrorBox } from '../ui.jsx';

export default function AuthPage() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login');
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setErr(''); setBusy(true);
    try { mode === 'login' ? await login(f.email, f.password) : await register(f.name, f.email, f.password); }
    catch (x) { setErr(x.message); } finally { setBusy(false); }
  };

  return (
    <div className="min-h-screen grid md:grid-cols-2">
      <section className="p-8 md:p-14 flex flex-col justify-center bg-ink text-paper">
        <h1 className="text-5xl font-extrabold tracking-tight">NEXUS</h1>
        <p className="mt-4 text-lg max-w-md opacity-90">Say the goal. NEXUS builds the plan, schedules your evening, learns why you miss tasks, and re-plans around you.</p>
        <p className="mt-6 text-sm opacity-70">Goal → Plan → Schedule → Execute → Analyse → Learn → Adapt</p>
      </section>
      <section className="p-8 md:p-14 flex items-center">
        <form onSubmit={submit} className="w-full max-w-sm space-y-3">
          <h2 className="text-xl font-semibold">{mode === 'login' ? 'Sign in' : 'Create your account'}</h2>
          {mode === 'register' && <input className="field" placeholder="Name" value={f.name} onChange={set('name')} required autoComplete="name" />}
          <input className="field" type="email" placeholder="Email" value={f.email} onChange={set('email')} required autoComplete="email" />
          <input className="field" type="password" placeholder="Password (8+ characters)" value={f.password} onChange={set('password')} required minLength={8} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
          <ErrorBox error={err} />
          <button className="btn btn-primary w-full" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}</button>
          <button type="button" className="muted underline" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setErr(''); }}>
            {mode === 'login' ? 'New here? Create an account' : 'Have an account? Sign in'}
          </button>
        </form>
      </section>
    </div>
  );
}