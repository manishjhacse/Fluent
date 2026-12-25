import mongoose from 'mongoose';

const profileSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  bio: {
    type: String,
    default: ''
  },
  github: {
    type: String,
    default: ''
  },
  linkedin: {
    type: String,
    default: ''
  },
  portfolio: {
    type: String,
    default: ''
  },
  preferredLanguage: {
    type: String,
    default: 'English'
  },
  experienceLevel: {
    type: String,
    default: 'Junior'
  },
  currentRole: {
    type: String,
    default: ''
  },
  education: [{
    degree: { type: String, default: '' },
    school: { type: String, default: '' },
    year: { type: String, default: '' }
  }],
  experience: [{
    role: { type: String, default: '' },
    company: { type: String, default: '' },
    duration: { type: String, default: '' },
    description: { type: String, default: '' }
  }],
  projects: [{
    title: { type: String, default: '' },
    description: { type: String, default: '' },
    technologies: [{ type: String }]
  }],
  completionPercentage: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

const Profile = mongoose.model('Profile', profileSchema);
export default Profile;
