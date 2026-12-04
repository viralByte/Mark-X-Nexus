import mongoose from 'mongoose';

const skill = { type: Number, default: 50 };
const schema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    xp: { type: Number, default: 0 },
    streak: { type: Number, default: 0 },
    lastActiveDay: { type: Number, default: -1 },
    skills: { dsa: skill, dev: skill, acad: skill, life: skill },
    achievements: [String],
    window: { start: { type: Number, default: 17 }, end: { type: Number, default: 23 } },
    tzOffset: { type: Number, default: 0 }, // minutes east of UTC
    handles: { leetcode: String, github: String, codechef: String },
    syncState: { type: mongoose.Schema.Types.Mixed, default: {} },
    lastChange: { note: String, at: Date },
  },
  { timestamps: true, minimize: false }
);

schema.methods.toPublic = function () {
  const o = this.toObject();
  delete o.passwordHash;
  delete o.__v;
  o.level = Math.floor(Math.sqrt(o.xp / 40)) + 1;
  return o;
};

export default mongoose.model('User', schema);