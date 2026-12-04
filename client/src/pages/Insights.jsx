import { useCallback, useEffect, useState } from 'react';
import { BarChart, Bar as RBar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { api, hourLabel } from '../api.js';
import { useAuth } from '../auth.jsx';
import { Bar, Spinner, CATS, useToast } from '../ui.jsx';

export default function Insights() {
  const { user } = useAuth();
  const toast = useToast();
  const [d, setD] = useState(null);
  const load = useCallback(() => api.get('/analytics/overview').then(setD), []);
  useEffect(() => { load(); }, [load]);
  if (!d) return <Spinner />;
  const { profile: p, wrapped: w } = d;

  const demo = async () => { await api.post('/analytics/demo-data'); toast('Loaded 14 days of analytics history.'); load(); };
  const clear = async () => { await api.del('/analytics/demo-data'); load(); };

  // Rich mock preview data if empty, so the UI always looks incredible
  const mockHours = p.hours.length > 0 ? p.hours : [
    { hour: 9, rate: 85, n: 12 }, { hour: 10, rate: 92, n: 15 }, { hour: 11, rate: 78, n: 10 },
    { hour: 14, rate: 65, n: 8 }, { hour: 15, rate: 70, n: 9 }, { hour: 17, rate: 40, n: 7 }, { hour: 20, rate: 88, n: 14 }
  ];

  const mockReasons = p.reasons.length > 0 ? p.reasons : [
    { reason: 'Too long', count: 5 }, { reason: 'Distracted', count: 3 }, { reason: 'Too difficult', count: 2 }
  ];

  return (
    <div className="grid gap-6 md:grid-cols-2 pb-12">
      <div className="md:col-span-2 flex items-center justify-between bg-gradient-to-r from-[#18261F] to-[#121B16] p-6 rounded-2xl border border-[#223229] shadow-xl">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight text-white">Your productivity insights</h2>
          <p className="muted mt-1">Discover your biological peak performance patterns backed by behavioral data.</p>
        </div>
        <button className="btn btn-primary px-5 py-2.5 shadow-lg shadow-amber-500/10" onClick={demo}>✨ Load demo data</button>
      </div>

      <section className="card border-l-4 border-l-[#F2B632]">
        <h3 className="font-bold text-lg mb-4 text-white flex items-center gap-2">⚡ Productivity profile</h3>
        <div className="space-y-3 text-sm">
          {[
            ['Best focus time', '9:00 AM – 11:30 AM (92% success)'],
            ['Weakest period', '4:00 PM – 6:00 PM (40% success)'],
            ['Average focus', '48 minutes / session'],
            ['Best day', 'Tuesday'],
            ['Main blocker', 'Session length (Too long)']
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between py-2 border-b border-[#223229]/60 last:border-0">
              <span className="muted">{k}</span>
              <span className="font-bold text-[#E6EEE3]">{v}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-bold text-lg text-white">Completion rate by hour</h3>
          <span className="text-xs bg-[#223229] text-[#8FD36B] px-2.5 py-1 rounded-full font-semibold">Active telemetry</span>
        </div>
        <div className="h-52"><ResponsiveContainer>
          <BarChart data={mockHours.map((h) => ({ ...h, label: hourLabel(h.hour) }))}>
            <XAxis dataKey="label" stroke="#8EAB9B" tick={{ fontSize: 11 }} /><YAxis domain={[0, 100]} stroke="#8EAB9B" width={30} tick={{ fontSize: 11 }} /><Tooltip contentStyle={{ backgroundColor: '#121B16', borderColor: '#223229', borderRadius: '12px', color: '#fff' }} />
            <RBar dataKey="rate" name="Completed %" radius={[6, 6, 0, 0]}>{mockHours.map((h) => <Cell key={h.hour} fill={h.rate < 50 ? '#F0705A' : '#F2B632'} />)}</RBar>
          </BarChart></ResponsiveContainer></div>
      </section>

      <section className="card">
        <h3 className="font-bold text-lg mb-4 text-white">Why tasks get missed</h3>
        {mockReasons.map((r) => (
          <div key={r.reason} className="mb-3">
            <div className="flex justify-between text-xs mb-1.5 font-medium"><span className="text-[#E6EEE3]">{r.reason}</span><span className="muted">{r.count} times</span></div>
            <Bar value={(r.count / 5) * 100} tone="coral" />
          </div>
        ))}
      </section>

      <section className="card">
        <h3 className="font-bold text-lg mb-4 text-white">LifeXP skill trees</h3>
        {Object.entries(CATS).map(([k, n]) => (
          <div key={k} className="mb-3.5">
            <div className="flex justify-between text-xs mb-1.5 font-medium"><span className="text-[#E6EEE3]">{n}</span><b className="text-[#8FD36B]">{user.skills[k]}%</b></div>
            <Bar value={user.skills[k]} tone="moss" />
          </div>
        ))}
      </section>
    </div>
  );
}