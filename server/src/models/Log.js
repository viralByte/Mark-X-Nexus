import mongoose from 'mongoose';

// One row per executed or missed task: the behavioural dataset that feeds the adaptive engine.
const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  task: { type: mongoose.Schema.Types.ObjectId, ref: 'Task' },
  day: { type: Number, required: true },
  hour: { type: Number, required: true },
  weekday: Number,
  estMin: Number,
  actualMin: Number,
  focusMin: Number,
  completed: { type: Boolean, required: true },
  category: String,
  reason: String,
  seeded: { type: Boolean, default: false },
});
export default mongoose.model('Log', schema);