// Adaptive scheduler: greedy, urgency-driven, energy-aware, burnout-aware.

export const urgency = (t, today) => {
  const left = t.dueDay - today;
  return t.priority * 2 + 6 / (Math.max(0, left) + 1) - t.postponed * 1.5 + t.difficulty * 0.2 + (left < 0 ? 4 : 0);
};

/**
 * @param tasks   pending tasks (plain objects)
 * @param opts    { today, nowMin, window:{start,end}, profile, cautious }
 * Starts from "now" when inside the free window, so rescheduling mid-evening is real.
 * Hard tasks (difficulty >= 3) are pulled into the user's best focus hours and pushed out of the weakest hour.
 * cautious=true inserts a recovery break after 90 min of work instead of 150 (Burnout Guardian).
 */
export function buildSchedule(tasks, { today, nowMin, window, profile, cautious = false }) {
  const ws = window.start * 60, we = window.end * 60;
  const tomorrow = nowMin >= we - 15;
  let cursor = tomorrow ? ws : Math.max(ws, Math.ceil(nowMin / 5) * 5);
  const pool = tasks.filter((t) => t.dueDay <= today + (tomorrow ? 2 : 1));
  const slots = [];
  const breakAfter = cautious ? 90 : 150;
  const best = profile?.best?.hour, worst = profile?.worst?.hour;
  let run = 0;

  while (pool.length) {
    if (run >= breakAfter && cursor + 20 <= we) {
      slots.push({ type: 'recovery', start: cursor, minutes: 20 });
      cursor += 20;
      run = 0;
    }
    const h = Math.floor(cursor / 60);
    const score = (t) => {
      let s = urgency(t, today);
      if (t.difficulty >= 3) {
        if (best != null && h >= best && h < best + 2) s += 2;
        if (worst != null && h === worst) s -= 2;
      }
      return s;
    };
    pool.sort((a, b) => score(b) - score(a));
    const i = pool.findIndex((t) => cursor + t.minutes <= we);
    if (i < 0) break;
    const [task] = pool.splice(i, 1);
    slots.push({ type: 'task', start: cursor, minutes: task.minutes, task });
    cursor += task.minutes + 10;
    run += task.minutes;
  }
  const load = slots.filter((s) => s.type === 'task').reduce((a, s) => a + s.minutes, 0) / 60;
  return { slots, overflow: pool, tomorrow, load };
}