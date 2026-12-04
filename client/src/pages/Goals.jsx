import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { Bar, ErrorBox, Spinner, useToast } from '../ui.jsx';

export default function Goals() {
  const toast = useToast();
  const [title, setTitle] = useState('');
  const [days, setDays] = useState(90);
  const [preview, setPreview] = useState(null);
  const [goals, setGoals] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  // Custom manual goal form state (separate from AI planner)
  const [customTitle, setCustomTitle] = useState('');
  const [customDays, setCustomDays] = useState(30);
  const [customTaskTitle, setCustomTaskTitle] = useState('');

  const load = () => api.get('/goals').then((r) => setGoals(r.goals)).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);

  // AI / Template Decomposer preview
  const decompose = async (goalTitle = title) => {
    if (!goalTitle || goalTitle.length < 3) return;
    setErr(''); setBusy(true);
    try { setPreview(await api.post('/goals/preview', { title: goalTitle, days })); } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };

  const savePreview = async () => {
    await api.post('/goals', { title: preview.title, days: preview.days, tasks: preview.tasks, milestones: preview.milestones });
    toast(`AI Plan added: ${preview.tasks.length} sessions scheduled.`);
    setPreview(null); setTitle(''); load();
  };

  // Completely separate manual custom goal creator
  const createCustomGoal = async (e) => {
    e.preventDefault();
    if (!customTitle.trim()) return;
    try {
      const taskTitle = customTaskTitle.trim() || 'Initial milestone task';
      await api.post('/goals', {
        title: customTitle.trim(),
        days: +customDays || 30,
        milestones: ['Custom Milestone'],
        tasks: [{ title: taskTitle, minutes: 45, category: 'acad', difficulty: 2, priority: 2, dueDay: 0 }]
      });
      toast(`Goal "${customTitle}" created successfully!`);
      setCustomTitle('');
      setCustomTaskTitle('');
      load();
    } catch (x) {
      toast(x.message || 'Failed to create goal');
    }
  };

  const remove = async (g) => { 
    if (confirm(`Delete "${g.title}" and its tasks?`)) { 
      await api.del(`/goals/${g._id}`); 
      toast('Goal deleted.');
      load(); 
    } 
  };
  const drop = (i) => setPreview({ ...preview, tasks: preview.tasks.filter((_, j) => j !== i) });

  return (
    <div className="grid gap-6 md:grid-cols-2 pb-12">
      
      {/* SECTION 1: AI / Template Smart Schedule Planner */}
      <section className="card border-l-4 border-l-[#F2B632] md:col-span-2 shadow-xl">
        <h2 className="text-2xl font-extrabold mb-1 text-white">Smart AI Goal Planner</h2>
        <p className="muted text-sm mb-4">Type any ambition and NEXUS will automatically decompose it into structured milestones and tasks.</p>
        <form onSubmit={(e) => { e.preventDefault(); decompose(title); }} className="flex flex-wrap gap-2.5">
          <input className="field flex-1 min-w-[240px]" placeholder="e.g. Master Full-Stack Engineering & System Design" value={title} onChange={(e) => setTitle(e.target.value)} required minLength={3} />
          <input className="field !w-24 text-center" type="number" min={7} max={365} value={days} onChange={(e) => setDays(e.target.value)} aria-label="Days" />
          <span className="muted self-center text-sm">days</span>
          <button className="btn btn-primary px-6" disabled={busy}>{busy ? 'Decomposing…' : 'Generate Plan'}</button>
        </form>
        <ErrorBox error={err} />
      </section>

      {/* SECTION 2: Separate Manual Custom Goal Creator */}
      <section className="card shadow-xl md:col-span-2">
        <h3 className="font-bold text-lg mb-1 text-white">Add Custom Goal Manually</h3>
        <p className="muted text-sm mb-4">Create your own personalized goals from scratch without AI templates.</p>
        <form onSubmit={createCustomGoal} className="grid sm:grid-cols-3 gap-3">
          <input className="field text-sm" placeholder="Goal title (e.g. Learn Spanish)" value={customTitle} onChange={(e) => setCustomTitle(e.target.value)} required />
          <input className="field text-sm" placeholder="First task title (e.g. Basic greetings)" value={customTaskTitle} onChange={(e) => setCustomTaskTitle(e.target.value)} />
          <div className="flex gap-2">
            <input className="field text-sm !w-24 text-center" type="number" min={1} max={365} value={customDays} onChange={(e) => setCustomDays(e.target.value)} title="Target days" />
            <button className="btn btn-primary flex-1 text-sm font-bold">Add Goal</button>
          </div>
        </form>
      </section>

      {/* AI Preview Box */}
      {preview && (
        <section className="card md:col-span-2 shadow-xl bg-[#18261F]/60 border border-[#F2B632]/40">
          <div className="flex flex-wrap justify-between gap-2 mb-3">
            <div>
              <h2 className="text-lg font-bold text-white">{preview.title}</h2>
              <p className="muted text-xs">{preview.tasks.length} sessions · {(preview.totalMinutes / 60).toFixed(1)} h total effort</p>
            </div>
            <div className="flex gap-2">
              <button className="btn btn-primary text-sm" onClick={savePreview}>Approve & Save Plan</button>
              <button className="btn text-sm" onClick={() => setPreview(null)}>Discard</button>
            </div>
          </div>
          {preview.milestones.map((m, mi) => (
            <details key={m} open className="mt-2 text-sm bg-[#121B16] p-2.5 rounded-xl border border-[#223229]">
              <summary className="font-semibold cursor-pointer text-white">{m}</summary>
              {preview.tasks.map((t, i) => t.milestoneIndex === mi && (
                <div key={i} className="flex justify-between gap-2 py-1.5 text-xs border-t border-[#223229]/60 mt-1">
                  <span className="text-[#E6EEE3]">{t.title} <span className="muted">· {t.minutes}m · diff {t.difficulty}/5</span></span>
                  <button className="muted underline text-[#F0705A] hover:text-red-400 font-semibold" onClick={() => drop(i)}>remove</button>
                </div>
              ))}
            </details>
          ))}
        </section>
      )}

      {/* SECTION 3: Synced Goals List */}
      <div className="md:col-span-2 flex items-center justify-between mt-2">
        <h3 className="font-bold text-xl text-white">Your active goals</h3>
        <span className="text-xs bg-[#223229] text-[#8FD36B] px-3 py-1 rounded-full font-semibold">Synced to Today tab</span>
      </div>

      {!goals ? <Spinner /> : goals.map((g) => {
        const total = g.done + g.pending;
        const pct = total ? Math.round((g.done / total) * 100) : 0;
        return (
          <section key={g._id} className="card shadow-xl flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-start mb-2">
                <h3 className="font-bold text-lg text-white">{g.title}</h3>
                <button className="muted text-xs underline hover:text-[#F0705A] transition-colors" onClick={() => remove(g)}>Delete goal</button>
              </div>
              <div className="flex justify-between text-xs muted mb-1.5">
                <span>{g.days} days duration</span>
                <span className="text-[#8FD36B] font-bold">{pct}% completed</span>
              </div>
              <Bar value={pct} tone="moss" />
            </div>
            <div className="flex justify-between items-center mt-5 pt-3 border-t border-[#223229] text-xs">
              <span className="muted">{g.done}/{total} tasks finished ({g.remainingHours}h left)</span>
              <span className="font-bold text-[#F2B632]">Linked to schedule</span>
            </div>
          </section>
        );
      })}
      {goals && !goals.length && !preview && (
        <div className="md:col-span-2 text-center py-8 muted card">
          No custom goals added yet. Create one above or use the AI planner to get started!
        </div>
      )}
    </div>
  );
}