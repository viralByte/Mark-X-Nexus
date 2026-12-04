import { Router } from 'express';
import Task from '../models/Task.js';
import { ah } from '../middleware/auth.js';
import { loadPlan, completeTask, missTask } from '../services/taskFlow.js';
import { dayNum } from '../services/time.js';

const r = Router();
const REASONS = ['Too difficult', 'Too long', 'Forgot', 'Distracted', 'Not enough time', 'Lost motivation'];
const find = (req) => Task.findOne({ _id: req.params.id, user: req.user._id });

r.get('/today', ah(async (req, res) => res.json(await loadPlan(req.user))));

r.get('/', ah(async (req, res) => {
  const q = { user: req.user._id };
  if (req.query.status) q.status = req.query.status;
  res.json({ tasks: await Task.find(q).sort('dueDay').limit(300).lean() });
}));

r.post('/', ah(async (req, res) => {
  const b = req.body || {};
  if (!b.title?.trim()) return res.status(400).json({ error: 'Task needs a title' });
  const task = await Task.create({
    user: req.user._id, title: b.title, minutes: +b.minutes || 45, category: b.category || 'acad',
    difficulty: +b.difficulty || 2, priority: +b.priority || 2,
    dueDay: Number.isFinite(+b.dueInDays) ? dayNum(req.user.tzOffset) + +b.dueInDays : dayNum(req.user.tzOffset),
  });
  res.status(201).json({ task });
}));

r.post('/:id/complete', ah(async (req, res) => {
  const task = await find(req);
  if (!task) return res.status(404).json({ error: 'Task not found' });
  if (task.status === 'done') return res.status(409).json({ error: 'Already completed' });
  const result = await completeTask(req.user, task, { actualMin: Math.max(1, Math.min(480, +req.body?.actualMin || 0)) || undefined });
  res.json({ ...result, user: req.user.toPublic() });
}));

r.post('/:id/miss', ah(async (req, res) => {
  const reason = req.body?.reason;
  if (!REASONS.includes(reason)) return res.status(400).json({ error: 'Pick a reason' });
  const task = await find(req);
  if (!task || task.status === 'done') return res.status(404).json({ error: 'Task not found' });
  res.json(await missTask(req.user, task, reason));
}));

r.delete('/:id', ah(async (req, res) => {
  await Task.deleteOne({ _id: req.params.id, user: req.user._id });
  res.json({ ok: true });
}));

export default r;