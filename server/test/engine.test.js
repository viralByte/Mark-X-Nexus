import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSchedule, urgency } from '../src/services/scheduler.js';
import { simulate } from '../src/services/simulator.js';
import { computeProfile, chunkCap, burnout } from '../src/services/analytics.js';
import { applyCompletion } from '../src/services/gamification.js';
import { expandPlan } from '../src/services/goalPlanner.js';
import { demoLogs } from '../src/services/demo.js';

const T = (o) => ({ title: 'x', minutes: 45, difficulty: 2, priority: 2, postponed: 0, dueDay: 10, ...o });
const win = { start: 17, end: 23 };

test('earlier deadlines outrank later ones', () => {
  assert.ok(urgency(T({ dueDay: 10 }), 10) > urgency(T({ dueDay: 12 }), 10));
});

test('schedule starts from now and overflows what does not fit', () => {
  const tasks = Array.from({ length: 8 }, (_, i) => T({ title: 't' + i, minutes: 60 }));
  const s = buildSchedule(tasks, { today: 10, nowMin: 20 * 60, window: win, profile: null });
  assert.equal(s.slots[0].start, 20 * 60);
  assert.ok(s.overflow.length > 0);
  s.slots.forEach((x) => assert.ok(x.start + x.minutes <= 23 * 60));
});

test('cautious mode inserts recovery earlier', () => {
  const tasks = Array.from({ length: 3 }, (_, i) => T({ title: 't' + i, minutes: 45 }));
  const base = { today: 10, nowMin: 0, window: win, profile: null };
  assert.equal(buildSchedule(tasks, base).slots.some((s) => s.type === 'recovery'), false);
  assert.equal(buildSchedule(tasks, { ...base, cautious: true }).slots.some((s) => s.type === 'recovery'), true);
});

test('hard task is pulled into the best focus hour', () => {
  const tasks = [T({ title: 'easy', difficulty: 1, priority: 2 }), T({ title: 'hard', difficulty: 4, priority: 2 })];
  const s = buildSchedule(tasks, { today: 10, nowMin: 0, window: win, profile: { best: { hour: 17 } } });
  assert.equal(s.slots[0].task.title, 'hard');
});

test('what-if: missed days slip the deadline and need recovery time', () => {
  const r = simulate({ needHours: 180, hoursPerDay: 2, missedDays: 5, baselineHours: 1 });
  assert.equal(r.daysClean, 90);
  assert.equal(r.daysWithMiss, 95);
  assert.equal(r.recoveryMinPerDay, 50);
  assert.equal(r.milestones[0].hours, 60 - 10);
});

test('profile from demo data finds long tasks fail more and shrinks sessions', () => {
  const logs = demoLogs('u', 100);
  const p = computeProfile(logs, 100);
  assert.ok(p.ready);
  assert.ok(p.shortRate > p.longRate);
  assert.equal(chunkCap(p), 45);
  assert.ok(burnout(p, 6).value > 0);
});

test('goal plan respects the session cap and spreads due dates', () => {
  const ms = [{ title: 'M', tasks: [{ title: 'Big', minutes: 180, category: 'dsa', difficulty: 3 }] }];
  const { tasks, totalMinutes } = expandPlan(ms, 30, 45, 100);
  assert.equal(tasks.length, 4);
  assert.equal(totalMinutes, 180);
  assert.ok(tasks.every((t) => t.minutes <= 45 && t.verify.platform === 'leetcode'));
  assert.ok(tasks[3].dueDay > tasks[0].dueDay);
});

test('streak increments on consecutive days and badges unlock', () => {
  const u = { xp: 0, streak: 2, lastActiveDay: 9, skills: { dsa: 50 }, achievements: [] };
  const r = applyCompletion(u, { minutes: 60, difficulty: 3, category: 'dsa' }, 10, true);
  assert.equal(u.streak, 3);
  assert.ok(r.unlocked.includes('On a roll') && r.unlocked.includes('Verified'));
  assert.equal(r.gained, 30 + 9 + 5);
});