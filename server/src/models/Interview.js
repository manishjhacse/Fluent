import mongoose from 'mongoose';

const interviewSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  resumeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Resume',
    default: null,
    index: true,
  },
  role: {
    type: String,
    required: true,
  },
  experienceLevel: {
    type: String,
    required: true,
  },
  difficulty: {
    type: String,
    required: true,
  },
  type: {
    type: String, // Technical, HR, Behavioral, Coding, System Design, Mixed
    required: true,
  },
  companyType: {
    type: String, // Startup, Product, Service, FAANG, Consulting, Banking
    required: true,
  },
  voiceEnabled: { type: Boolean, default: false },
  questionCount: Number,
  duration: {
    type: Number, // In minutes, e.g., 15, 30, 45, 60
    default: 30,
  },
  status: {
    type: String,
    enum: ['pending', 'active', 'completed', 'stopped'],
    default: 'pending',
  },
  startedAt: Date,
  expiresAt: Date,
  stopReason: { type: String, enum: ['expired', 'early'] },
  currentQuestionIndex: {
    type: Number,
    default: 0,
  },
  notes: {
    type: String,
    default: '',
  },
}, {
  timestamps: true,
});

interviewSchema.index({ status: 1, expiresAt: 1 });

const Interview = mongoose.model('Interview', interviewSchema);
export default Interview;
