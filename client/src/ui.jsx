import { createContext, useContext, useState, useRef, useCallback } from 'react';

const TONES = { saffron: 'bg-saffron', moss: 'bg-moss', coral: 'bg-coral' };
export const Bar = ({ value, tone = 'saffron' }) => (
  <div className="h-2 rounded-full bg-line overflow-hidden" role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}>
    <div className={`h-full ${TONES[tone]} motion-safe:transition-all duration-500`} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
  </div>
);

const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }) {
  const [msg, setMsg] = useState('');
  const t = useRef();
  const show = useCallback((m) => { setMsg(m); clearTimeout(t.current); t.current = setTimeout(() => setMsg(''), 5000); }, []);
  return (
    <ToastCtx.Provider value={show}>
      {children}
      {msg && <div role="status" className="fixed bottom-4 left-1/2 -translate-x-1/2 max-w-[92vw] bg-ink text-paper px-4 py-2 rounded-xl shadow-lg z-50">{msg}</div>}
    </ToastCtx.Provider>
  );
}

export const Spinner = () => <div className="muted py-8 text-center">Loading…</div>;
export const ErrorBox = ({ error }) => error ? <div role="alert" className="text-coral text-sm my-2">{error}</div> : null;

export const CATS = { dsa: 'Coding', dev: 'Building', acad: 'Academics', life: 'Discipline' };