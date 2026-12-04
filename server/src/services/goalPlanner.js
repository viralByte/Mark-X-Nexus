/** Splits milestone tasks into sessions no longer than `cap` minutes and spreads them across the goal's days. */
export function expandPlan(milestones, days, cap, startDay) {
  const sessions = [];
  milestones.forEach((m, mi) =>
    m.tasks.forEach((t) => {
      const k = Math.ceil(t.minutes / cap);
      for (let i = 0; i < k; i++) {
        sessions.push({
          title: k > 1 ? `${t.title} (${i + 1}/${k})` : t.title,
          milestone: m.title, milestoneIndex: mi,
          minutes: Math.min(cap, t.minutes - i * cap),
          category: t.category, difficulty: t.difficulty,
        });
      }
    })
  );
  const n = sessions.length || 1;
  sessions.forEach((s, i) => {
    s.dueDay = startDay + 1 + Math.floor((i * Math.max(1, days - 1)) / n);
    s.priority = 2;
    if (s.category === 'dsa') s.verify = { platform: 'leetcode', count: 1 };
    else if (s.category === 'dev' && /build|deploy|project|api|auth/i.test(s.title)) s.verify = { platform: 'github', count: 1 };
  });
  return { tasks: sessions, totalMinutes: sessions.reduce((a, s) => a + s.minutes, 0) };
}