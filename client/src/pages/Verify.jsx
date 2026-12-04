import { useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { useToast, ErrorBox } from '../ui.jsx';

const P = [['leetcode', 'LeetCode username'], ['github', 'GitHub username'], ['codechef', 'CodeChef handle (experimental)']];

export default function Verify() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [h, setH] = useState({ leetcode: '', github: '', codechef: '', ...(user.handles || {}) });
  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const save = async () => { setUser((await api.patch('/auth/me', { handles: h })).user); toast('Handles saved.'); };
  const sync = async () => {
    setErr(''); setBusy(true);
    try { await save(); const r = await api.post('/sync'); setRes(r); setUser(r.user); toast(r.verified.length ? `Verified ${r.verified.length} task(s).` : 'Synced. No new activity found.'); }
    catch (e) { setErr(e.message); } finally { setBusy(false); }
  };

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <section className="card border-l-[6px] border-l-saffron shadow-sm">
        <h2 className="text-2xl font-extrabold mb-1">Auto-verified progress</h2>
        <p className="muted text-sm mb-4">Connect your accounts to let NEXUS verify your real work and award bonus XP.</p>
        {P.map(([k, label]) => <input key={k} className="field mb-3 text-sm" placeholder={label} value={h[k] || ''} onChange={(e) => setH({ ...h, [k]: e.target.value })} />)}
        <ErrorBox error={err} />
        <div className="flex gap-2 mt-2"><button className="btn text-sm" onClick={save}>Save</button><button className="btn btn-primary text-sm" onClick={sync} disabled={busy}>{busy ? 'Syncing…' : 'Sync now'}</button></div>
      </section>
      <section className="card shadow-sm">
        <h3 className="font-bold text-base mb-3">Sync results</h3>
        {!res ? <p className="muted text-sm">Nothing synced in this session yet.</p> : <div className="space-y-2 text-sm">
          {Object.entries(res.found).map(([k, v]) => <p key={k}><b>{k}</b>: {v.count} found today</p>)}
          {Object.entries(res.errors).map(([k, v]) => <p key={k} className="text-coral">{k}: {v}</p>)}
          {res.verified.map((t) => <p key={t} className="text-moss">✓ {t}</p>)}
        </div>}
      </section>
    </div>
  );
}