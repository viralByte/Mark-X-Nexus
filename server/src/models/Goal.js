import mongoose from 'mongoose';

const schema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true },
    days: { type: Number, default: 90 },
    startDay: Number,
    totalMinutes: Number,
    milestones: [String],
  },
  { timestamps: true }
);
export default mongoose.model('Goal', schema);