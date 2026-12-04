import { useEffect, useRef, useState } from 'react';

export default function FocusTimer({ task, onFinish, onStop }) {
  const total = task.minutes * 60;
  const [left, setLeft] = useState(total);
  const done = useRef(false);

  useEffect(() => {
    const id = setInterval(() => setLeft((l) => l - 1), 1000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (left <= 0 && !done.current) { done.current = true; onFinish(task.minutes); }
  }, [left, onFinish, task.minutes]);

  const elapsedMin = Math.max(1, Math.round((total - left) / 60));
  const mm = String(Math.max(0, Math.floor(left / 60))).padStart(2, '0'), ss = String(Math.max(0, left % 60)).padStart(2, '0');
  return (
    <div className="card border-l-[6px] border-l-saffron mb-4 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h3 className="font-semibold">Focus session: {task.title}</h3>
        <div className="text-5xl font-extrabold tracking-tight tabular-nums" aria-live="off">{mm}:{ss}</div>
      </div>
      <div className="flex gap-2">
        <button className="btn btn-primary" onClick={() => onFinish(elapsedMin)}>Finish now</button>
        <button className="btn" onClick={onStop}>Stop</button>
      </div>
    </div>
  );
}