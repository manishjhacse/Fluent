import mongoose from 'mongoose';

const taskSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 200 },
  isCompleted: { type: Boolean, default: false },
}, { _id: true }); // explicit _id so .id() works correctly

const skillTrackSchema = new mongoose.Schema({
  skill: { type: String, required: true },
  level: { type: Number, default: 0, min: 0, max: 100 },
  improvement: { type: Number, default: 0 },
  trend: { type: [Number], default: [] },
}, { _id: true });

const analyticsSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
    index: true,
  },
  totalInterviews: { type: Number, default: 0 },
  practiceHours: { type: Number, default: 0 },
  averageScore: { type: Number, default: 0, min: 0, max: 100 },
  highestScore: { type: Number, default: 0, min: 0, max: 100 },
  lowestScore: { type: Number, default: 0, min: 0, max: 100 },
  interviewStreak: { type: Number, default: 0 },
  lastInterviewDate: { type: Date },
  weeklyProgress: [{
    day: { type: String, required: true },
    score: { type: Number, default: 0, min: 0, max: 100 },
    _id: false,
  }],
  monthlyProgress: [{
    month: { type: String, required: true },
    score: { type: Number, default: 0, min: 0, max: 100 },
    _id: false,
  }],
  skillsTracking: [skillTrackSchema],
  todos: [taskSchema],
}, {
  timestamps: true,
});

const Analytics = mongoose.model('Analytics', analyticsSchema);
export default Analytics;
