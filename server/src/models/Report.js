import mongoose from 'mongoose';

const reportSchema = new mongoose.Schema({
  interviewId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Interview',
    required: true,
    unique: true,
    index: true,
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  // Copy key info from Interview so report is self-contained
  role: { type: String, default: '' },
  experienceLevel: { type: String, default: '' },
  difficulty: String,
  interviewType: { type: String, default: '' },

  // Scores (0-100)
  overallScore: { type: Number, default: 0, min: 0, max: 100 },
  technicalScore: { type: Number, default: 0, min: 0, max: 100 },
  communicationScore: { type: Number, default: 0, min: 0, max: 100 },
  confidenceScore: { type: Number, default: 0, min: 0, max: 100 },
  behavioralScore: { type: Number, default: 0, min: 0, max: 100 },
  resumeKnowledgeScore: { type: Number, default: 0, min: 0, max: 100 },
  codingScore: { type: Number, default: 0, min: 0, max: 100 },
  grammarScore: { type: Number, default: 0, min: 0, max: 100 },
  clarityScore: { type: Number, default: 0, min: 0, max: 100 },
  problemSolvingScore: { type: Number, default: 0, min: 0, max: 100 },
  timeManagementScore: { type: Number, default: 0, min: 0, max: 100 },

  // Qualitative
  answerQuality: String,
  improvementSuggestions: [String],
  weakAreas: [String],
  strongAreas: [String],
  recommendedResources: [{
    title: String,
    url: String,
    type: { type: String, enum: ['book', 'article', 'video', 'course', 'other'], default: 'other' },
  }],
  aiSummary: String,
  publicObservations: [String],
  pdfUrl: { type: String, default: '' },

  // Share token for public link
  shareToken: { type: String, unique: true, sparse: true },
}, {
  timestamps: true,
});

reportSchema.index({ userId: 1, createdAt: -1 });

const Report = mongoose.model('Report', reportSchema);
export default Report;
