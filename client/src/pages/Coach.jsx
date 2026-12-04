import { useRef, useEffect, useState } from 'react';
import { api } from '../api.js';

const IDEAS = ['Why did my schedule change?', 'When do I focus best?', 'Am I at risk of burnout?', 'What should I do first?'];

export default function Coach() {
  const [msgs, setMsgs] = useState([{ who: 'bot', text: 'Ask me about your plan, your focus patterns, or why something moved.' }]);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const end = useRef();
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [msgs]);

  const ask = async (text) => {
    if (!text.trim() || busy) return;
    setMsgs((m) => [...m, { who: 'me', text }]); setQ(''); setBusy(true);
    try { const r = await api.post('/coach', { message: text }); setMsgs((m) => [...m, { who: 'bot', text: r.reply, src: r.source }]); }
    catch (e) { setMsgs((m) => [...m, { who: 'bot', text: e.message }]); } finally { setBusy(false); }
  };

  return (
    <section className="card max-w-2xl mx-auto shadow-sm">
      <h2 className="text-2xl font-extrabold mb-1">Your explainable coach</h2>
      <p className="muted text-sm mb-4">Ask anything about your plan, progress, or productivity.</p>
      <div className="space-y-3 max-h-[45vh] overflow-y-auto pr-2 mb-4" aria-live="polite">
        {msgs.map((m, i) => <div key={i} className={`rounded-xl px-4 py-2.5 text-sm w-fit max-w-[90%] ${m.who === 'me' ? 'ml-auto bg-saffron text-[#1B1400]' : 'bg-paper border border-line'}`}>{m.text}{m.src && <div className="muted text-[10px] mt-1">{m.src === 'gemini' ? 'Gemini AI' : 'Rule-based engine'}</div>}</div>)}
        <div ref={end} />
      </div>
      <div className="flex flex-wrap gap-1.5 mb-4">{IDEAS.map((i) => <button key={i} className="btn text-xs py-1 px-2.5" onClick={() => ask(i)}>{i}</button>)}</div>
      <form onSubmit={(e) => { e.preventDefault(); ask(q); }} className="flex gap-2">
        <input className="field text-sm" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask your coach..." maxLength={500} />
        <button className="btn btn-primary px-5 text-sm" disabled={busy}>Send</button>
      </form>
    </section>
  );
}