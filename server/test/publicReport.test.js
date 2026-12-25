import test from 'node:test';
import assert from 'node:assert/strict';
import Report from '../src/models/Report.js';
import Answer from '../src/models/Answer.js';
import { getSharedReport } from '../src/controllers/interviewController.js';
import Question from '../src/models/Question.js';
import { observations, publicReport } from '../src/services/publicReport.js';

test('public response includes only the name, interview details, scores and approved feedback', async t => {
  const token = 'a'.repeat(32);
  const secret = 'private interview answer about a client project';
  const doc = {
    role: 'Frontend Engineer', difficulty: 'medium', interviewType: 'technical',
    overallScore: 85, clarityScore: 0, technicalScore: 90, createdAt: '2026-12-24',
    _id: secret, shareToken: token, userId: { name: 'Manish Kumar Jha', email: secret, _id: secret }, interviewId: secret,
    experienceLevel: 'Junior', transcript: secret, weakAreas: [secret], grammarScore: 58,
    answers: [secret], aiSummary: "Strong understanding of React rendering.", answerQuality: secret, codeSubmitted: secret,
    improvementSuggestions: [secret, 'Practice error handling.'], strongAreas: [secret, 'React architecture'], pdfUrl: secret,
    publicObservations: ['tradeoffs', secret, '__proto__', 'tradeoffs', 'missingTests'],
  };
  t.mock.method(Report, 'findOne', query => {
    assert.deepEqual(query, { shareToken: token });
    return { select(fields) {
      assert.doesNotMatch(fields, /transcript|shareToken|grammar|codeSubmitted|userAnswer/);
      return { populate(path, projection) {
        assert.equal(path, 'userId');
        assert.equal(projection, 'name -_id');
        return { lean: async () => doc };
      } };
    } };
  });
  t.mock.method(Answer, 'find', query => {
    assert.equal(query.interviewId, doc.interviewId);
    return { select: () => ({ lean: async () => [
      { userAnswer: secret }, {}, {}, {}, { isSkipped: true },
    ] }) };
  });
  t.mock.method(Question, 'find', query => {
    assert.equal(query.interviewId, doc.interviewId);
    return { select: () => ({ lean: async () => Array(5).fill({ text: 'What is state?' }) }) };
  });
  const response = await new Promise((resolve, reject) => {
    getSharedReport({ params: { token } }, {
      set(headers) { assert.match(headers['Cache-Control'], /no-store/); },
      status(code) { assert.equal(code, 200); return this; },
      json: resolve,
    }, reject);
  });
  assert.deepEqual(response.data, { report: {
    role: doc.role, difficulty: doc.difficulty, interviewType: doc.interviewType,
    createdAt: doc.createdAt, overallScore: 85, clarityScore: 0, technicalScore: 90,
    candidateName: 'Manish Kumar Jha', experienceLevel: 'Junior', grade: 'A',
    summary: doc.aiSummary, strengths: ['React architecture'], improvements: ['Practice error handling.'],
    performanceLevel: 'Strong Performance', hireability: 'Strong Hire', answeredQuestions: 4, totalQuestions: 5,
  } });
});

test('filters excerpts, grammar and contact details and falls back to structured feedback', () => {
  const answer = 'I used a private API for this project';
  const result = publicReport({
    aiSummary: 'The candidate said ' + answer,
    strongAreas: ['Good grammar', 'email@example.org'],
    improvementSuggestions: ['Improve grammatical accuracy'],
    weakAreas: ['The candidate said ' + answer],
    publicObservations: ['tradeoffs', 'missingTests'],
  }, [answer]);
  assert.equal(result.summary, '');
  assert.deepEqual(result.strengths, [observations.tradeoffs]);
  assert.deepEqual(result.improvements, [observations.missingTests]);
});

test('older reports use the same fallback fields as the private overview', () => {
  const result = publicReport({ answerQuality: 'Clear reasoning.', weakAreas: ['Test boundary conditions.'] });
  assert.equal(result.summary, 'Clear reasoning.');
  assert.deepEqual(result.improvements, ['Test boundary conditions.']);
});
