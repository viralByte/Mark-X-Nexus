import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import auth, { ah } from '../middleware/auth.js';

const r = Router();
const sign = (u) => jwt.sign({ id: u._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
const bad = (res, msg, code = 400) => res.status(code).json({ error: msg });

r.post('/register', ah(async (req, res) => {
  const { name, email, password, tzOffset } = req.body || {};
  if (!name?.trim() || !/^\S+@\S+\.\S+$/.test(email || '')) return bad(res, 'Enter a name and a valid email');
  if (!password || password.length < 8) return bad(res, 'Password must be at least 8 characters');
  if (await User.findOne({ email: email.toLowerCase() })) return bad(res, 'That email is already registered', 409);
  const user = await User.create({
    name, email, tzOffset: Number.isFinite(+tzOffset) ? +tzOffset : 0, passwordHash: await bcrypt.hash(password, 11),
  });
  res.status(201).json({ token: sign(user), user: user.toPublic() });
}));

r.post('/login', ah(async (req, res) => {
  const { email, password, tzOffset } = req.body || {};
  const user = await User.findOne({ email: (email || '').toLowerCase() }).select('+passwordHash');
  if (!user || !(await bcrypt.compare(password || '', user.passwordHash))) return bad(res, 'Wrong email or password', 401);
  if (Number.isFinite(+tzOffset)) { user.tzOffset = +tzOffset; await user.save(); }
  res.json({ token: sign(user), user: user.toPublic() });
}));

r.get('/me', auth, (req, res) => res.json({ user: req.user.toPublic() }));

r.patch('/me', auth, ah(async (req, res) => {
  const { name, window, handles } = req.body || {};
  const u = req.user;
  if (name?.trim()) u.name = name.trim();
  if (window) {
    const s = +window.start, e = +window.end;
    if (!(s >= 0 && e <= 24 && e - s >= 1)) return bad(res, 'Free window must be at least one hour');
    u.window = { start: s, end: e };
  }
  if (handles) for (const k of ['leetcode', 'github', 'codechef']) if (k in handles) u.handles[k] = String(handles[k] || '').trim() || undefined;
  await u.save();
  res.json({ user: u.toPublic() });
}));

export default r;