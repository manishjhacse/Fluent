// Older reports may only have structured feedback available.
export const observations = {
  tradeoffs: 'The candidate compared alternatives and explained the trade-offs behind the decision.',
  evidence: 'Specific examples and measurable outcomes supported the main points.',
  structure: 'The explanation connected the problem, the action taken and the result.',
  constraints: 'The candidate identified constraints and explained how they shaped the solution.',
  testing: 'The proposed checks covered both normal operation and edge cases.',
  ownership: 'The candidate distinguished their own contributions from the team’s work.',
  missingEvidence: 'The impact would be clearer with a baseline and a measurable result.',
  missingAlternatives: 'Comparing the proposed approach with one alternative would make the reasoning easier to evaluate.',
  missingTests: 'The solution needs a concrete test for a boundary condition or failure case.',
  missingOwnership: 'The examples would be stronger with a clearer account of the candidate’s own decisions.',
  missingStructure: 'Leading with the conclusion and then giving one supporting example would make the explanation easier to follow.',
  missingComplexity: 'The technical explanation would benefit from a time and space complexity estimate.',
};

const marks = ['overallScore', 'technicalScore', 'communicationScore', 'confidenceScore',
  'problemSolvingScore', 'clarityScore'];

export const publicFields = ['userId', 'interviewId', 'role', 'experienceLevel', 'interviewType',
  'difficulty', 'createdAt', 'publicObservations', 'aiSummary', 'answerQuality', 'strongAreas',
  'improvementSuggestions', 'weakAreas', ...marks].join(' ');

// Check existing AI feedback for verbatim excerpts before exposing it on a shared link.
function feedbackFilter(privateText) {
  const normalize = text => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const excerpts = new Set();
  for (const text of privateText) {
    if (!text) continue;
    const words = normalize(text).split(' ');
    if (words.length < 6) {
      if (words.length >= 3) excerpts.add(words.join(' '));
      continue;
    }
    for (let i = 0; i <= words.length - 6; i++) excerpts.add(words.slice(i, i + 6).join(' '));
  }
  return value => {
    if (typeof value !== 'string' || !value.trim()) return false;
    if (/[@“”"]|https?:\/\/|\b(gramma\w*|transcript|submitted code|user answer)\b|(?:\d[ -]?){10}|[`]{3}/i.test(value)) return false;
    const normalized = ' ' + normalize(value) + ' ';
    for (const excerpt of excerpts) if (normalized.includes(' ' + excerpt + ' ')) return false;
    return true;
  };
}

export function publicReport(doc, privateText = []) {
  const allowed = feedbackFilter(privateText);
  const cleanList = values => [...new Set((values || []).filter(allowed).map(item => item.trim()))];
  const keys = [...new Set(doc.publicObservations || [])]
    .filter(key => typeof key === 'string' && Object.hasOwn(observations, key));
  const strengths = cleanList(doc.strongAreas);
  const improvements = cleanList(doc.improvementSuggestions);
  if (!improvements.length) improvements.push(...cleanList(doc.weakAreas));
  const report = {
    candidateName: doc.userId?.name?.trim() || null, experienceLevel: doc.experienceLevel,
    role: doc.role, interviewType: doc.interviewType, difficulty: doc.difficulty, createdAt: doc.createdAt,
    summary: [doc.aiSummary, doc.answerQuality].find(allowed)?.trim() || '',
    strengths: strengths.length ? strengths : keys.filter(key => !key.startsWith('missing')).map(key => observations[key]),
    improvements: improvements.length ? improvements : keys.filter(key => key.startsWith('missing')).map(key => observations[key]),
  };
  for (const field of marks) {
    if (Number.isFinite(doc[field]) && doc[field] >= 0 && doc[field] <= 100) report[field] = doc[field];
  }
  return report;
}
