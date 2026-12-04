import { Router } from 'express';
import Task from '../models/Task.js';
import Goal from '../models/Goal.js';
import Log from '../models/Log.js';
import { ah } from '../middleware/auth.js';
import { simulate } from '../services/simulator.js';
import { coachReply } from '../services/ai.js';
import { loadPlan, completeTask } from '../services/taskFlow.js';
import { urgency } from '../services/scheduler.js';
import { fetchers } from '../services/platforms.js';
import { dayNum } from '../services/time.js';

export const whatIf = Router();
whatIf.post('/', ah(async (req, res) => {
  const u = req.user, today = dayNum(u.tzOffset);
  const hoursPerDay = Math.max(0.25, Math.min(12, +req.body?.hoursPerDay || 2));
  const missedDays = Math.max(0, Math.min(60, Math.round(+req.body?.missedDays || 0)));
  const match = { user: u._id, status: 'pending' };
  if (req.body?.goalId) match.goal = req.body.goalId;
  const [{ min = 0 } = {}] = await Task.aggregate([{ $match: match }, { $group: { _id: null, min: { $sum: '$minutes' } } }]);
  const logs = await Log.find({ user: u._id, completed: true, day: { $gte: today - 14 } }).lean();
  const baseline = logs.reduce((a, l) => a + (l.actualMin || 0), 0) / 60 / 14;
  const goal = req.body?.goalId ? await Goal.findOne({ _id: req.body.goalId, user: u._id }).lean() : null;
  res.json({
    ...simulate({ needHours: min ? min / 60 : 180, hoursPerDay, missedDays, baselineHours: baseline || 1 }),
    goal: goal?.title || null, usedDefault: !min, baselineHours: +baseline.toFixed(1),
  });
}));

export const coach = Router();
coach.post('/', ah(async (req, res) => {
  const message = String(req.body?.message || '').trim().slice(0, 500);
  if (!message) return res.status(400).json({ error: 'Ask a question' });
  const plan = await loadPlan(req.user);
  const ctx = {
    profile: { best: plan.profile.best, worst: plan.profile.worst, topReason: plan.profile.topReason, avgFocus: plan.profile.avgFocus, shortRate: plan.profile.shortRate, longRate: plan.profile.longRate },
    burnout: plan.burnout, top: plan.top.map((t) => t.title), pending: plan.pending,
    lastChange: req.user.lastChange, streak: req.user.streak,
  };
  res.json(await coachReply(message, ctx));
}));

export const sync = Router();
sync.post('/', ah(async (req, res) => {
  const u = req.user, today = dayNum(u.tzOffset), st = u.syncState || {};
  const found = {}, errors = {}, verified = [];
  
  for (const p of Object.keys(fetchers)) {
    const handle = u.handles?.[p];
    if (!handle) continue;
    try {
      // Set a quick timeout wrapper or safe fetch
      found[p] = await Promise.race([
        fetchers[p](handle, u, st),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Platform request timed out')), 5000))
      ]);
    } catch (e) { 
      errors[p] = e.message; 
    }
  }

  for (const p of Object.keys(found)) {
    let usedToday = p !== 'codechef' && st[p]?.day === today ? st[p].used : 0;
    let remaining = (found[p]?.count || 0) - usedToday;
    
    const tasks = (await Task.find({ user: req.user._id, status: 'pending', 'verify.platform': p }).lean())
      .sort((a, b) => urgency(b, today) - urgency(a, today));
      
    for (const t of tasks) {
      const need = t.verify?.count || 1;
      if (need > remaining) continue;
      await completeTask(u, await Task.findById(t._id), { verified: true });
      remaining -= need;
      verified.push(t.title);
      if (p === 'codechef') st.codechef = { base: (st.codechef?.base ?? 0) + need };
      else { usedToday += need; st[p] = { day: today, used: usedToday }; }
    }
  }

  u.syncState = st;
  u.markModified('syncState');
  await u.save();
  res.json({ found, errors, verified, user: u.toPublic() });
}));