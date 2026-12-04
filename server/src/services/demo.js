import { weekdayOf } from './time.js';

const prng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

/** Synthetic behavioural history: realistic student routine, long tasks and late afternoons fail more. */
export function demoLogs(userId, today, days = 14) {
  const r = prng(7), H = [9, 10, 11, 14, 15, 17, 18, 19, 21], E = [30, 45, 60, 90, 120, 180], C = ['dsa', 'dev', 'acad'];
  const out = [];
  for (let d = days; d >= 1; d--) {
    for (let i = 0; i < 4; i++) {
      const hour = H[Math.floor(r() * H.length)], estMin = E[Math.floor(r() * E.length)], category = C[Math.floor(r() * 3)];
      const p = 0.9 - (estMin > 60 ? 0.3 : 0) - (hour >= 16 && hour <= 18 ? 0.22 : 0) + (hour <= 11 ? 0.08 : 0) - (d <= 3 ? 0.22 : 0);
      const completed = r() < p;
      out.push({
        user: userId, day: today - d, hour, weekday: weekdayOf(today - d), estMin, category, completed, seeded: true,
        actualMin: completed ? Math.round(estMin * (0.8 + r() * 0.5)) : 0,
        focusMin: completed ? Math.round(28 + r() * 38) : 0,
        reason: completed ? undefined : estMin > 60 && r() < 0.7 ? 'Too long' : ['Distracted', 'Forgot', 'Lost motivation', 'Too difficult'][Math.floor(r() * 4)],
      });
    }
  }
  return out;
}