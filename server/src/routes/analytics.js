import { Router } from 'express';
import Log from '../models/Log.js';
import { ah } from '../middleware/auth.js';
import { computeProfile, wrapped } from '../services/analytics.js';
import { demoLogs } from '../services/demo.js';
import { dayNum } from '../services/time.js';
import { gemini } from '../services/ai.js';

const r = Router();

r.get('/overview', ah(async (req, res) => {
  const today = dayNum(req.user.tzOffset);
  const logs = await Log.find({ user: req.user._id, day: { $gte: today - 30 } }).lean();
  const profile = computeProfile(logs, today);
  const w = wrapped(logs, today, profile, req.user);
  const ai = profile.ready && await gemini(
    `Write a 2-sentence encouraging weekly reflection using only this data: ${JSON.stringify({ week: w.thisWeek, last: w.lastWeek, delta: w.delta, best: profile.best, topReason: profile.topReason })}`,
    { system: 'You write short, specific, honest productivity reflections.' }
  );
  if (ai) w.reflection = ai.trim();
  res.json({ profile, wrapped: w, hasDemo: logs.some((l) => l.seeded) });
}));

// Synthetic seed data so the adaptive engine has history before real usage exists.
r.post('/demo-data', ah(async (req, res) => {
  await Log.deleteMany({ user: req.user._id, seeded: true });
  await Log.insertMany(demoLogs(req.user._id, dayNum(req.user.tzOffset)));
  res.json({ ok: true });
}));
r.delete('/demo-data', ah(async (req, res) => {
  await Log.deleteMany({ user: req.user._id, seeded: true });
  res.json({ ok: true });
}));

export default r;