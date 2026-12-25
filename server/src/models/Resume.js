import mongoose from 'mongoose';

const resumeSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  fileUrl:       { type: String, required: true },
  publicId:      { type: String, default: '' },   // ImageKit file ID
  interviewSummary: { type: mongoose.Schema.Types.Mixed, select: false },
  extractedText: { type: String, default: '' },

  // ── Async parse status ──────────────────────────────────────────────────
  // pending  → file uploaded, AI parsing queued
  // parsing  → AI call in progress
  // done     → fully parsed, all fields populated
  // failed   → AI parse failed (errorMessage explains why)
  parseStatus: {
    type: String,
    enum: ['pending', 'parsing', 'done', 'failed'],
    default: 'pending',
    index: true,
  },
  parseError: { type: String, default: '' },

  // ── Parsed fields (populated once parseStatus = 'done') ────────────────
  skills:     [String],
  experience: [{ role: String, company: String, duration: String, description: String }],
  projects:   [{ title: String, technologies: [String], description: String }],
  education:  [{ degree: String, school: String, year: String }],
  score:      { type: Number, default: 0 },
  strengths:  [String],
  weaknesses: [String],
  suggestions:[String],
}, {
  timestamps: true,
});

resumeSchema.index({ userId: 1, createdAt: -1 });

const Resume = mongoose.model('Resume', resumeSchema);
export default Resume;
