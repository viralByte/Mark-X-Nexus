import mongoose from 'mongoose';

const schema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    goal: { type: mongoose.Schema.Types.ObjectId, ref: 'Goal', index: true },
    title: { type: String, required: true, trim: true },
    milestone: String,
    minutes: { type: Number, default: 45, min: 5, max: 480 },
    category: { type: String, enum: ['dsa', 'dev', 'acad', 'life'], default: 'acad' },
    difficulty: { type: Number, min: 1, max: 5, default: 2 },
    priority: { type: Number, min: 1, max: 3, default: 2 },
    dueDay: { type: Number, required: true }, // days since epoch in the user's timezone
    status: { type: String, enum: ['pending', 'done'], default: 'pending', index: true },
    postponed: { type: Number, default: 0 },
    verified: { type: Boolean, default: false },
    verify: { platform: { type: String, enum: ['leetcode', 'github', 'codechef'] }, count: { type: Number, default: 1 } },
    completedAt: Date,
  },
  { timestamps: true }
);
export default mongoose.model('Task', schema);