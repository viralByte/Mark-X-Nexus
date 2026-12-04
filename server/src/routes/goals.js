import { Router } from 'express';
import Goal from '../models/Goal.js';
import Task from '../models/Task.js';
import Log from '../models/Log.js';
import { ah } from '../middleware/auth.js';
import { decomposeGoal } from '../services/ai.js';
import { expandPlan } from '../services/goalPlanner.js';
import { computeProfile, chunkCap } from '../services/analytics.js';
import { dayNum } from '../services/time.js';

const r = Router();

// Preview: AI decomposition, resized to the user's own procrastination profile.
r.post('/preview', ah(async (req, res) => {
  const title = String(req.body?.title || '').trim();
  const days = Math.max(7, Math.min(365, +req.body?.days || 90));
  if (title.length < 3) return res.status(400).json({ error: 'Describe your goal in a few words' });
  const today = dayNum(req.user.tzOffset);
  const logs = await Log.find({ user: req.user._id, day: { $gte: today - 30 } }).lean();
  const cap = chunkCap(computeProfile(logs, today));
  const { milestones, source } = await decomposeGoal(title, days);
  const plan = expandPlan(milestones, days, cap, today);
  res.json({ title, days, cap, source, milestones: milestones.map((m) => m.title), ...plan });
}));

// Create: persists the (possibly edited) preview as a goal with tasks.
r.post('/', ah(async (req, res) => {
  const { title, days, tasks, milestones } = req.body || {};
  if (!title || !Array.isArray(tasks) || !tasks.length || tasks.length > 400) return res.status(400).json({ error: 'Nothing to save' });
  const goal = await Goal.create({
    user: req.user._id, title, days, milestones, startDay: dayNum(req.user.tzOffset),
    totalMinutes: tasks.reduce((a, t) => a + (+t.minutes || 0), 0),
  });
  await Task.insertMany(tasks.map((t) => ({
    user: req.user._id, goal: goal._id, title: t.title, milestone: t.milestone, minutes: t.minutes, category: t.category,
    difficulty: t.difficulty, priority: t.priority || 2, dueDay: t.dueDay, verify: t.verify,
  })));
  res.status(201).json({ goal });
}));

r.get('/', ah(async (req, res) => {
  const goals = await Goal.find({ user: req.user._id }).sort('-createdAt').lean();
  const agg = await Task.aggregate([
    { $match: { user: req.user._id, goal: { $in: goals.map((g) => g._id) } } },
    { $group: { _id: { goal: '$goal', status: '$status' }, n: { $sum: 1 }, min: { $sum: '$minutes' } } },
  ]);
  res.json({
    goals: goals.map((g) => {
      const done = agg.find((a) => String(a._id.goal) === String(g._id) && a._id.status === 'done') || { n: 0, min: 0 };
      const pend = agg.find((a) => String(a._id.goal) === String(g._id) && a._id.status === 'pending') || { n: 0, min: 0 };
      return { ...g, done: done.n, pending: pend.n, remainingHours: +(pend.min / 60).toFixed(1) };
    }),
  });
}));

r.delete('/:id', ah(async (req, res) => {
  await Task.deleteMany({ user: req.user._id, goal: req.params.id });
  await Goal.deleteOne({ _id: req.params.id, user: req.user._id });
  res.json({ ok: true });
}));

export default r;