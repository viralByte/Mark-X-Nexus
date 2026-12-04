import Task from '../models/Task.js';
import Log from '../models/Log.js';
import { dayNum, minuteOfDay, hourOf, weekdayOf } from './time.js';
import { buildSchedule, urgency } from './scheduler.js';
import { computeProfile, burnout, chunkCap } from './analytics.js';
import { applyCompletion } from './gamification.js';

/** Everything the Today screen needs: ranked tasks, schedule, profile and burnout state. */
export async function loadPlan(user) {
  const today = dayNum(user.tzOffset), nowMin = minuteOfDay(user.tzOffset);
  const [tasks, logs] = await Promise.all([
    Task.find({ user: user._id, status: 'pending' }).lean(),
    Log.find({ user: user._id, day: { $gte: today - 30 } }).lean(),
  ]);
  const profile = computeProfile(logs, today);
  const base = { today, nowMin, window: user.window, profile };
  let schedule = buildSchedule(tasks, base);
  const risk = burnout(profile, schedule.load);
  if (risk.value > 25) schedule = buildSchedule(tasks, { ...base, cautious: true });
  const ranked = [...tasks].sort((a, b) => urgency(b, today) - urgency(a, today));
  return {
    today, profile, burnout: burnout(profile, schedule.load), schedule, cap: chunkCap(profile),
    top: ranked.slice(0, 3), rest: Math.max(0, ranked.length - 3), pending: ranked.length,
  };
}

export async function completeTask(user, task, { actualMin, verified = false } = {}) {
  const today = dayNum(user.tzOffset), minutes = actualMin || task.minutes;
  task.status = 'done';
  task.completedAt = new Date();
  task.verified = verified;
  await task.save();
  await Log.create({
    user: user._id, task: task._id, day: today, hour: hourOf(user.tzOffset), weekday: weekdayOf(today),
    estMin: task.minutes, actualMin: minutes, focusMin: minutes, completed: true, category: task.category,
  });
  const result = applyCompletion(user, task, today, verified);
  await user.save();
  return result;
}

const order = (plan) => plan.schedule.slots.filter((s) => s.type === 'task').map((s) => s.task.title);

/** Procrastination Intelligence: log why, then resize/postpone and explain what moved. */
export async function missTask(user, task, reason) {
  const before = order(await loadPlan(user));
  const today = dayNum(user.tzOffset);
  await Log.create({
    user: user._id, task: task._id, day: today, hour: hourOf(user.tzOffset), weekday: weekdayOf(today),
    estMin: task.minutes, actualMin: 0, focusMin: 0, completed: false, category: task.category, reason,
  });
  task.postponed += 1;
  let note = '';
  if ((reason === 'Too long' || reason === 'Too difficult') && task.minutes >= 40) {
    const half = Math.ceil(task.minutes / 2 / 5) * 5;
    await Task.create({
      user: user._id, goal: task.goal, milestone: task.milestone, category: task.category, difficulty: task.difficulty,
      priority: task.priority, verify: task.verify, minutes: half, dueDay: task.dueDay + 1, title: `${task.title} (part 2)`,
    });
    task.minutes = half;
    task.title = `${task.title} (part 1)`;
    note = `Split into two ${half}-minute sessions. `;
  } else if (reason === 'Not enough time' || reason === 'Forgot') {
    task.dueDay += 1;
  }
  await task.save();
  const after = order(await loadPlan(user));
  const moved = before.filter((t, i) => after[i] !== t).slice(0, 3);
  const full = `Schedule updated. ${note}${moved.length ? `Moved: ${moved.join(', ')}. ` : ''}Reason logged: ${reason}.`;
  user.lastChange = { note: full, at: new Date() };
  await user.save();
  return { note: full };
}