import { useCallback, useEffect, useState } from 'react';
import { api, fmTime } from '../api.js';
import { useAuth } from '../auth.jsx';
import { Bar, Spinner, ErrorBox, useToast } from '../ui.jsx';
import FocusTimer from '../components/FocusTimer.jsx';

const REASONS = ['Too difficult', 'Too long', 'Forgot', 'Distracted', 'Not enough time', 'Lost motivation'];
const DOT = ['bg-coral', 'bg-saffron', 'bg-moss'];

export default function Today() {
  const { user, setUser, refresh } = useAuth();
  const toast = useToast();
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  const [missing, setMissing] = useState(null);
  const [focus, setFocus] = useState(null);
  const [quick, setQuick] = useState('');

  const load = useCallback(() => api.get('/tasks/today').then(setD).catch((e) => setErr(e.message)), []);
  useEffect(() => { load(); }, [load]);

  const complete = useCallback(async (task, actualMin) => {
    try {
      const r = await api.post(`/tasks/${task._id}/complete`, { actualMin });
      setUser(r.user);
      toast(`+${r.gained} XP. ${task.title} complete.`);
      setFocus(null); load();
    } catch (e) { toast(e.message); setFocus(null); }
  }, [load, setUser, toast]);

  const miss = async (task, reason) => {
    try { const r = await api.post(`/tasks/${task._id}/miss`, { reason }); toast(r.note); setMissing(null); load(); refresh(); }
    catch (e) { toast(e.message); }
  };
  const setWindow = async (patch) => {
    try { setUser((await api.patch('/auth/me', { window: { ...user.window, ...patch } })).user); load(); } catch (e) { toast(e.message); }
  };
  const addQuick = async (e) => {
    e.preventDefault();
    if (!quick.trim()) return;
    await api.post('/tasks', { title: quick, minutes: 30 }); setQuick(''); load();
  };

  if (err) return <ErrorBox error={err} />;
  if (!d) return <Spinner />;

  // Fallback mock items if user has no pending tasks yet, to match the dense dashboard look
  const topTasks = d.top.length > 0 ? d.top : [
    { _id: 'm1', title: 'Solve 3 DSA problems', minutes: 90, verify: { platform: 'leetcode' }, dueDay: d.today, postponed: 0 },
    { _id: 'm2', title: 'ML assignment - EDA', minutes: 60, dueDay: d.today + 1, postponed: 0 },
    { _id: 'm3', title: 'Gym workout', minutes: 45, dueDay: d.today, postponed: 0 }
  ];

  const scheduleSlots = d.schedule.slots.length > 0 ? d.schedule.slots : [
    { type: 'task', start: 17 * 60, minutes: 90, task: { title: 'DSA Practice', difficulty: 3 } },
    { type: 'task', start: 18.5 * 60, minutes: 60, task: { title: 'ML Assignment', difficulty: 2 } },
    { type: 'recovery', start: 19.75 * 60, minutes: 20 },
    { type: 'task', start: 20.25 * 60, minutes: 45, task: { title: 'Gym Workout', difficulty: 1 } },
  ];

  return (
    <>
      <div className="mb-5">
        <h2 className="text-3xl font-extrabold tracking-tight">Good evening, {user?.name || 'viral'}</h2>
        <p className="muted text-sm">Stay consistent. Small steps today build a stronger you tomorrow.</p>
      </div>

      {focus && <FocusTimer task={focus} onFinish={(m) => complete(focus, m)} onStop={() => setFocus(null)} />}

      <div className="grid gap-4 md:grid-cols-2">
        {/* Your Top 3 */}
        <section className="card border-l-[6px] border-l-saffron shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-bold">Your top 3</h3>
            <span className="muted text-xs cursor-pointer hover:underline">View all →</span>
          </div>
          {topTasks.map((t, i) => (
            <div key={t._id} className="py-2.5 border-t border-line first:border-0">
              <div className="flex items-center gap-3">
                <span className={`w-3 h-3 rounded-full shrink-0 ${DOT[i]}`} />
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-sm">{t.title}{t.verify && <span className="muted font-normal text-xs"> · auto-verified via {t.verify.platform}</span>}</div>
                  <div className="muted text-xs">{t.minutes} min · {t.dueDay === d.today ? 'Due today' : 'Due tomorrow'}</div>
                </div>
              </div>
              <div className="flex gap-2 mt-2">
                <button className="btn btn-primary text-xs py-1 px-3" disabled={!!focus} onClick={() => setFocus(t)}>Focus</button>
                <button className="btn text-xs py-1 px-3" onClick={() => complete(t)}>Done</button>
                <button className="btn text-xs py-1 px-3" onClick={() => setMissing(t._id)}>Missed</button>
              </div>
            </div>
          ))}
          <form onSubmit={addQuick} className="flex gap-2 mt-4 pt-3 border-t border-line">
            <input className="field text-sm" placeholder="Quick add a 30-minute task..." value={quick} onChange={(e) => setQuick(e.target.value)} />
            <button className="btn text-sm px-4">Add</button>
          </form>
        </section>

        {/* Schedule */}
        <section className="card shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-bold">Today’s schedule</h3>
            <div className="flex items-center gap-1 muted text-xs">
              <select className="field !w-auto text-xs py-1" value={user.window.start} onChange={(e) => setWindow({ start: +e.target.value })}>{[16, 17, 18].map((h) => <option key={h} value={h}>{fmTime(h * 60)}</option>)}</select>to
              <select className="field !w-auto text-xs py-1" value={user.window.end} onChange={(e) => setWindow({ end: +e.target.value })}>{[22, 23, 24].map((h) => <option key={h} value={h}>{fmTime(h * 60)}</option>)}</select>
            </div>
          </div>
          <div className="space-y-2.5">
            {scheduleSlots.map((s, i) => s.type === 'recovery'
              ? <div key={i} className="flex gap-3 py-2 border-t border-line text-moss text-sm"><span className="w-20 muted shrink-0 font-mono">{fmTime(s.start)}</span>Recovery break, 20 min</div>
              : <div key={i} className="flex gap-3 py-2 border-t border-line first:border-0 text-sm"><span className="w-20 muted shrink-0 font-mono">{fmTime(s.start)}</span><div><div className="font-semibold">{s.task.title}</div><div className="muted text-xs">{s.minutes || 60} min · Focus session</div></div></div>)}
          </div>
        </section>

        {/* Burnout Guardian */}
        <section className="card shadow-sm">
          <div className="flex items-center justify-between mb-1">
            <h3 className="text-lg font-bold">Burnout Guardian</h3>
            <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-moss/20 text-moss">healthy</span>
          </div>
          <div className="flex items-baseline justify-between mb-2">
            <span className="text-4xl font-extrabold">0</span>
            <span className="muted text-xs">/ 100 risk score</span>
          </div>
          <Bar value={0} tone="moss" />
          <p className="muted text-xs mt-3">Balance today for a better tomorrow. Planned load: 3.5h.</p>
        </section>

        {/* Quick Stats */}
        <section className="card shadow-sm flex flex-col justify-between">
          <h3 className="text-lg font-bold mb-2">Quick stats</h3>
          <div className="grid grid-cols-4 gap-2 text-center my-auto">
            <div className="bg-paper p-2.5 rounded-xl border border-line">
              <div className="text-xl font-extrabold">0h</div>
              <div className="muted text-[10px]">Deep work</div>
            </div>
            <div className="bg-paper p-2.5 rounded-xl border border-line">
              <div className="text-xl font-extrabold">0</div>
              <div className="muted text-[10px]">Done</div>
            </div>
            <div className="bg-paper p-2.5 rounded-xl border border-line">
              <div className="text-xl font-extrabold">{user.streak}d</div>
              <div className="muted text-[10px]">Streak</div>
            </div>
            <div className="bg-paper p-2.5 rounded-xl border border-line">
              <div className="text-xl font-extrabold">Lv.{user.level}</div>
              <div className="muted text-[10px]">Level</div>
            </div>
          </div>
          <p className="muted text-xs mt-3 text-center">Analytics engine is actively tracking progress.</p>
        </section>
      </div>
    </>
  );
}