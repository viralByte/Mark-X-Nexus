import { useEffect, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, CartesianGrid } from 'recharts';
import { api } from '../api.js';
import { Bar } from '../ui.jsx';

export default function WhatIf() {
  const [goals, setGoals] = useState([]);
  const [goalId, setGoalId] = useState('');
  const [h, setH] = useState(2);
  const [m, setM] = useState(5);
  const [r, setR] = useState(null);

  useEffect(() => { api.get('/goals').then((x) => setGoals(x.goals)); }, []);
  useEffect(() => {
    const t = setTimeout(() => api.post('/whatif', { goalId: goalId || undefined, hoursPerDay: h, missedDays: m }).then(setR).catch(() => {}), 200);
    return () => clearTimeout(t);
  }, [goalId, h, m]);

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <section className="card border-l-[6px] border-l-saffron shadow-sm">
        <h2 className="text-2xl font-extrabold mb-1">What if…?</h2>
        <p className="muted text-sm mb-4">Simulate different scenarios and see the impact on your goal.</p>
        <label className="muted block text-xs mb-1">Goal
          <select className="field mt-1 text-sm" value={goalId} onChange={(e) => setGoalId(e.target.value)}>
            <option value="">All pending tasks</option>{goals.map((g) => <option key={g._id} value={g._id}>{g.title}</option>)}
          </select></label>
        <label className="muted block text-xs mt-3">Hours per day: <b className="text-ink text-sm">{h}h</b>
          <input type="range" min="0.5" max="6" step="0.5" value={h} onChange={(e) => setH(+e.target.value)} className="w-full accent-[#E8A317] mt-1" /></label>
        <label className="muted block text-xs mt-3">Days missed: <b className="text-ink text-sm">{m} days</b>
          <input type="range" min="0" max="20" value={m} onChange={(e) => setM(+e.target.value)} className="w-full accent-[#E8A317] mt-1" /></label>
      </section>

      {r && <>
        <section className="card shadow-sm">
          <h3 className="font-bold text-base mb-3">Projection at {h} h/day</h3>
          <div className="space-y-2 text-sm">
            {r.milestones.slice(0, 3).map((x) => <div key={x.day} className="flex justify-between py-1 border-t border-line first:border-0"><span className="muted">After {x.day} days</span><b>{x.hours} h ({x.problems} DSA problems)</b></div>)}
            <div className="flex justify-between py-1 border-t border-line"><span className="muted">Goal total</span><span>{r.needHours} h → <b>{r.daysWithMiss} days</b></span></div>
          </div>
        </section>
        <section className="card shadow-sm">
          <h3 className="font-bold text-base mb-1">If you miss {m} days</h3>
          <p className="text-sm mt-1">Deadline slips by <b className={m ? 'text-coral' : 'text-moss'}>{r.slipDays} days</b>.</p>
          <p className="text-sm mt-1">Recovery: add <b>{r.recoveryMinPerDay} min/day</b> for {r.recoveryDays} days.</p>
          <div className="my-3"><Bar value={(r.recoveryMinPerDay / 60) * 100} tone={r.recoveryMinPerDay > 40 ? 'coral' : 'moss'} /></div>
          <p className="muted text-xs">{r.advice}</p>
        </section>
        <section className="card shadow-sm md:col-span-2">
          <h3 className="font-bold text-base mb-2">Cumulative hours progression</h3>
          <div className="h-52"><ResponsiveContainer>
            <LineChart data={r.series}><CartesianGrid strokeOpacity={0.15} /><XAxis dataKey="day" tick={{ fontSize: 11 }} /><YAxis width={34} tick={{ fontSize: 11 }} /><Tooltip /><Legend />
              <Line dataKey="baseline" name="Current pace" stroke="#8EA397" dot={false} strokeWidth={2} />
              <Line dataKey="scenario" name="Scenario" stroke="#E8A317" dot={false} strokeWidth={3} /></LineChart></ResponsiveContainer></div>
        </section>
      </>}
    </div>
  );
}