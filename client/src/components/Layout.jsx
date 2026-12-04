import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { Bar } from '../ui.jsx';

const tabs = [['/', 'Today'], ['/goals', 'Goals'], ['/insights', 'Insights'], ['/whatif', 'What-if'], ['/verify', 'Verify'], ['/coach', 'Coach']];

export default function Layout() {
  const { user, logout } = useAuth();
  const base = (user.level - 1) ** 2 * 40, next = user.level ** 2 * 40;
  return (
    <div className="max-w-5xl mx-auto px-4 pb-16 pt-4">
      <header className="flex flex-wrap items-center gap-4 mb-3">
        <h1 className="text-2xl font-extrabold tracking-tight">NEXUS</h1>
        <div className="flex-1 min-w-[220px]">
          <div className="flex justify-between text-sm"><b>Level {user.level}</b><span className="muted">{user.xp} XP · {user.streak}-day streak</span></div>
          <Bar value={((user.xp - base) / (next - base)) * 100} />
        </div>
        <span className="muted hidden sm:inline">{user.name}</span>
        <button className="btn" onClick={logout}>Sign out</button>
      </header>
      <nav className="flex gap-1 overflow-x-auto border-b-2 border-line mb-5" aria-label="Main">
        {tabs.map(([to, label]) => (
          <NavLink key={to} to={to} end={to === '/'}
            className={({ isActive }) => `px-3 py-2 font-semibold whitespace-nowrap -mb-0.5 border-b-[3px] ${isActive ? 'border-saffron text-ink' : 'border-transparent text-mute hover:text-ink'}`}>
            {label}
          </NavLink>
        ))}
      </nav>
      <Outlet />
    </div>
  );
}