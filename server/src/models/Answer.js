import mongoose from 'mongoose';

const answerSchema = new mongoose.Schema({
  interviewId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Interview',
    required: true,
    index: true,
  },
  questionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Question',
    required: true,
    index: true,
  },
  userAnswer: {
    type: String,
    default: '',
  },
  codeSubmitted: {
    type: String,
    default: '',
  },
  codeLanguage: {
    type: String,
    default: '',
  },
  audioUrl: {
    type: String,
    default: '',
  },
  // Voice analytics
  speechConfidence: { type: Number, default: null },
  pausesCount: { type: Number, default: null },
  speechDuration: { type: Number, default: null },
  isSkipped: { type: Boolean, default: false },

  gradingStatus: { type: String, enum: ['pending', 'graded', 'unavailable', 'skipped'] },
  // AI evaluation
  evaluation: {
    score: { type: Number, default: 0, min: 0, max: 100 },
    technicalAccuracy: { type: Number, default: 0, min: 0, max: 100 },
    communication: { type: Number, default: 0, min: 0, max: 100 },
    confidence: { type: Number, default: 0, min: 0, max: 100 },
    grammar: { type: Number, default: 0, min: 0, max: 100 },
    clarity: { type: Number, default: 0, min: 0, max: 100 },
    completeness: { type: Number, default: 0, min: 0, max: 100 },
    problemSolving: { type: Number, default: 0, min: 0, max: 100 },
    feedback: { type: String, default: '' },
    strengths: [String],
    weaknesses: [String],
    suggestedAnswer: { type: String, default: '' },
    suggestedCode: { type: String, default: '' },     // ← was missing, caused UI bug
    topicsToLearn: [String],
  },
}, {
  timestamps: true,
});

answerSchema.index({ interviewId: 1, questionId: 1 }, { unique: true });
answerSchema.index({ interviewId: 1, createdAt: 1 });

const Answer = mongoose.model('Answer', answerSchema);
export default Answer;
