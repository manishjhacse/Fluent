import mongoose from 'mongoose';

const adminSettingsSchema = new mongoose.Schema({
  key: {
    type: String,
    required: true,
    unique: true,
    default: 'system_config',
  },
  promptTemplates: {
    resumeParserPrompt: {
      type: String,
      default: 'Extract skills, projects, experience, education, and technologies from the following resume text. Output strict JSON with properties: name, skills (array), experience (array of objects with role, company, duration, description), projects (array of objects with title, technologies (array), description), education (array of objects with degree, school, year), score (0-100), strengths (array), weaknesses (array), suggestions (array).',
    },
    questionGeneratorPrompt: {
      type: String,
      default: 'Generate a list of {{count}} interview questions for a {{role}} at {{experienceLevel}} level, difficulty: {{difficulty}}, interview type: {{type}}, company type: {{companyType}}. Use their resume if provided: {{resumeText}}. Output in JSON format as an array of objects, each containing: text, type ("conceptual" or "coding" or "behavioral" or "scenario"), expectedTopics (array of strings), codeSnippet (string, empty if not coding), testCases (array of objects with input, output, isHidden, optional). Ensure coding questions are relevant and formatted correctly.',
    },
    answerEvaluatorPrompt: {
      type: String,
      default: 'You are an elite technical interviewer. Evaluate the candidate\'s answer. Context - Role: {{role}}, Question: {{questionText}}, Answer: {{answerText}}. If it was a coding question, also analyze the code submitted: {{codeSubmitted}} with language {{codeLanguage}}. Evaluate and return a JSON object with properties: score (0-100), technicalAccuracy (0-100), communication (0-100), confidence (0-100), grammar (0-100), clarity (0-100), completeness (0-100), problemSolving (0-100), feedback (string), strengths (array of strings), weaknesses (array of strings), suggestedAnswer (string), topicsToLearn (array of strings). Use the STAR method format where appropriate for behavioral answers.',
    },
    reportGeneratorPrompt: {
      type: String,
      default: 'Generate an overall report summary of an interview. Metadata - Role: {{role}}, Experience: {{experienceLevel}}, Type: {{type}}. Session Transcript: {{transcript}}. Output strict JSON with properties: overallScore (0-100), technicalScore (0-100), communicationScore (0-100), confidenceScore (0-100), behavioralScore (0-100), resumeKnowledgeScore (0-100), codingScore (0-100), grammarScore (0-100), clarityScore (0-100), problemSolvingScore (0-100), timeManagementScore (0-100), answerQuality (detailed summary string), improvementSuggestions (array of strings), weakAreas (array of strings), strongAreas (array of strings), recommendedResources (array of objects with title, url, type).',
    },
  },
  questionTemplates: [{
    role: String,
    type: String,
    difficulty: String,
    text: String,
    expectedTopics: [String],
    codeSnippet: String,
  }],
  featureFlags: {
    enableAIInterviews: {
      type: Boolean,
      default: true,
    },
    enablePublicRegistration: {
      type: Boolean,
      default: true,
    },
    enablePremiumPlans: {
      type: Boolean,
      default: true,
    },
    enableMaintenanceMode: {
      type: Boolean,
      default: false,
    },
  },
}, {
  timestamps: true,
});

const AdminSettings = mongoose.model('AdminSettings', adminSettingsSchema);
export default AdminSettings;
