import mongoose from 'mongoose';

const questionSchema = new mongoose.Schema({
  interviewId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Interview',
    required: true,
    index: true,
  },
  text: {
    type: String,
    required: true,
  },
  type: {
    type: String,
    enum: ['conceptual', 'coding', 'behavioral', 'scenario'],
    default: 'conceptual',
  },
  stage: String,
  isFollowUp: { type: Boolean, default: false },
  expectedTopics: [String],
  codeSnippet: {
    type: String, // template code for coding round
    default: '',
  },
  codeLanguage: {
    type: String,
    default: '',
  },
  testCases: [{
    input: String,
    output: String,
    isHidden: Boolean,
  }],
  order: {
    type: Number,
    required: true,
  },
  difficulty: String,
}, {
  timestamps: true,
});

questionSchema.index({ interviewId: 1, order: 1 }, { unique: true });

const Question = mongoose.model('Question', questionSchema);
export default Question;
