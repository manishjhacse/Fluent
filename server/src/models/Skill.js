import mongoose from 'mongoose';

const skillSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  name: {
    type: String,
    required: true,
    trim: true,
  },
  category: {
    type: String,
    enum: ['Technical', 'Soft Skill', 'Tool', 'Language', 'Framework', 'Other'],
    default: 'Technical',
  },
  proficiency: {
    type: String,
    enum: ['Beginner', 'Intermediate', 'Advanced', 'Expert'],
    default: 'Intermediate',
  },
}, {
  timestamps: true,
});

// Unique compound index — prevent duplicate skill entries per user
skillSchema.index({ userId: 1, name: 1 }, { unique: true });

const Skill = mongoose.model('Skill', skillSchema);
export default Skill;
