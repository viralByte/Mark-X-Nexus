import { WEEKDAYS } from './time.js';

const pct = (a, b) => (b ? Math.round((100 * a) / b) : 0);
const rate = (a) => pct(a.filter((x) => x.completed).length, a.length);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** Turns raw execution logs into the user's productivity profile. */
export function computeProfile(logs, today) {
  const byHour = {}, byDay = {};
  logs.forEach((l) => {
    (byHour[l.hour] ??= []).push(l);
    if (l.weekday != null) (byDay[l.weekday] ??= []).push(l);
  });
  const hours = Object.keys(byHour).map(Number).sort((a, b) => a - b)
    .map((hour) => ({ hour, rate: rate(byHour[hour]), n: byHour[hour].length }));
  const solid = hours.filter((h) => h.n >= 3);
  const best = solid.length ? solid.reduce((a, b) => (b.rate > a.rate ? b : a)) : null;
  const worstRaw = solid.length ? solid.reduce((a, b) => (b.rate < a.rate ? b : a)) : null;
  const worst = worstRaw && best && worstRaw.hour !== best.hour ? worstRaw : null;

  const focus = logs.filter((l) => l.completed && l.focusMin > 0);
  const avgFocus = focus.length ? Math.round(focus.reduce((a, l) => a + l.focusMin, 0) / focus.length) : 0;
  const shortRate = rate(logs.filter((l) => l.estMin <= 60));
  const longRate = rate(logs.filter((l) => l.estMin > 60));

  const why = {};
  logs.filter((l) => !l.completed && l.reason).forEach((l) => (why[l.reason] = (why[l.reason] || 0) + 1));
  const reasons = Object.entries(why).sort((a, b) => b[1] - a[1]).map(([reason, count]) => ({ reason, count }));

  const days = Object.keys(byDay).map((k) => ({ k: +k, r: rate(byDay[k]), n: byDay[k].length })).filter((d) => d.n >= 2);
  const bestDay = days.length ? WEEKDAYS[days.reduce((a, b) => (b.r > a.r ? b : a)).k] : null;

  const categories = {};
  ['dsa', 'dev', 'acad', 'life'].forEach((c) => (categories[c] = rate(logs.filter((l) => l.category === c))));
  const recent = rate(logs.filter((l) => l.day >= today - 2));
  const prior = rate(logs.filter((l) => l.day < today - 2 && l.day >= today - 9));

  return {
    ready: logs.length >= 12, samples: logs.length, hours, best, worst, avgFocus, shortRate, longRate,
    reasons, topReason: reasons[0]?.reason || null, bestDay, categories, recent, prior,
  };
}

/** Max session length: shrink to 45 min if long tasks keep getting postponed. */
export const chunkCap = (p) =>
  p.ready && (p.topReason === 'Too long' || p.longRate + 15 < p.shortRate) ? 45 : 60;

export function burnout(p, loadHours) {
  const drop = p.ready ? Math.max(0, p.prior - p.recent) : 0;
  const value = Math.round(clamp(drop * 1.6 + Math.max(0, loadHours - 4) * 15, 0, 100));
  return { value, level: value > 60 ? 'high' : value > 30 ? 'rising' : 'healthy', drop, loadHours: +loadHours.toFixed(1) };
}

const week = (logs, today, from, to) => {
  const z = logs.filter((l) => l.day <= today - from && l.day >= today - to);
  const ok = z.filter((l) => l.completed);
  return {
    tasks: ok.length,
    focusHours: +(ok.reduce((s, l) => s + (l.actualMin || l.estMin || 0), 0) / 60).toFixed(1),
    rate: rate(z),
  };
};

export function wrapped(logs, today, profile, user) {
  const thisWeek = week(logs, today, 0, 6), lastWeek = week(logs, today, 7, 13);
  const delta = lastWeek.tasks ? Math.round((100 * (thisWeek.tasks - lastWeek.tasks)) / lastWeek.tasks) : 0;
  const cats = Object.entries(profile.categories).sort((a, b) => b[1] - a[1]);
  const reflection = !profile.ready
    ? 'Log a few more sessions and NEXUS will write your reflection.'
    : `${delta >= 0 ? 'Output rose' : 'Output fell'} ${Math.abs(delta)}% versus last week. ` +
      (profile.best ? `You complete the most work around ${profile.best.hour}:00. ` : '') +
      (profile.topReason ? `Your main blocker is "${profile.topReason}", so sessions are being resized. ` : '') +
      (profile.recent < profile.prior ? 'Completion dipped in the last 3 days; recovery time has been added.' : 'Keep protecting your best hours.');
  return { thisWeek, lastWeek, delta, streak: user.streak, strongest: cats[0]?.[0], reflection };
}