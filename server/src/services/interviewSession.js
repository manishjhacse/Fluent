import Interview from '../models/Interview.js';
import Answer from '../models/Answer.js';
import AIService from './AIService.js';
import CustomError from '../utils/CustomError.js';

export function clockState(session, now = Date.now()) {
  const remainingMs = session.status === 'active' ? Math.max(0, +session.expiresAt - now) : 0;
  return { serverNow: now, remainingMs, status: session.status };
}

export function checkActive(session) {
  if (session.status === 'stopped') throw new CustomError('Interview has ended.', 410);
  if (session.status !== 'active') throw new CustomError('Interview session is not active.', 400);
  if (session.expiresAt && clockState(session).remainingMs === 0) throw new CustomError('Interview time expired.', 410);
}

// Compare-and-set so duplicate starts and rejoins cannot add time.
export async function startClock(session, now = new Date()) {
  if (session.status === 'active' && session.expiresAt && session.expiresAt <= now) {
    await expireSessions(session.userId, now);
    return Interview.findOne({ _id: session._id, userId: session.userId });
  }
  if (session.expiresAt || !['pending', 'active'].includes(session.status)) return session;
  const startedAt = session.startedAt || (session.status === 'pending' ? now : session.createdAt);
  const filter = { _id: session._id, userId: session.userId };
  return await Interview.findOneAndUpdate(
    { ...filter, status: session.status, expiresAt: null },
    { $set: { status: 'active', startedAt, expiresAt: new Date(+startedAt + session.duration * 60000) } },
    { new: true }
  ) || Interview.findOne(filter);
}

export const getMaxQuestions = interview => interview.questionCount ?? (interview.difficulty === 'easy' ? 5 : 6);

export function expireSessions(userId, now = new Date()) {
  return Interview.updateMany(
    { status: 'active', expiresAt: { $lte: now }, ...(userId ? { userId } : {}) },
    { $set: { status: 'stopped', stopReason: 'expired' } }
  );
}

export function stoppedResult(interview, answers) {
  const submitted = answers.filter(a => !a.isSkipped);
  const scores = submitted.map(a => a.evaluation?.score).filter(Number.isFinite);
  return {
    answeredQuestions: submitted.length,
    totalQuestions: getMaxQuestions(interview),
    gradedQuestions: scores.length,
    overallScore: scores.length ? Math.round(scores.reduce((sum, value) => sum + value, 0) / scores.length) : null,
  };
}

export async function includeStoppedResults(sessions) {
  const stopped = sessions.filter(s => s.status === 'stopped');
  if (!stopped.length) return;
  const answers = await Answer.find({ interviewId: { $in: stopped.map(s => s._id) } })
    .select('interviewId isSkipped evaluation.score').lean();
  for (const session of stopped) {
    const rows = answers.filter(a => String(a.interviewId) === String(session._id));
    Object.assign(session, stoppedResult(session, rows));
  }
}

// Pending status is durable. The map only coalesces work within this process.
const jobs = new Map();
export function gradeAnswer(answer, question, interview) {
  const id = String(answer._id);
  if (jobs.has(id)) return jobs.get(id);
  const job = (async () => {
    let evaluation;
    try {
      evaluation = await AIService.evaluateAnswer({
        role: interview.role, experienceLevel: interview.experienceLevel, difficulty: interview.difficulty,
        stage: question.stage, questionText: question.text, expectedTopics: question.expectedTopics,
        type: question.type, answerText: answer.userAnswer, codeSubmitted: answer.codeSubmitted,
        codeLanguage: answer.codeLanguage, speechConfidence: answer.speechConfidence,
        pausesCount: answer.pausesCount, speechDuration: answer.speechDuration,
      });
    } catch (err) {
      console.warn('Answer evaluation unavailable:', err.message);
      evaluation = { score: null, feedback: 'Answer saved. Evaluation unavailable.' };
    }
    const gradingStatus = Number.isFinite(evaluation.score) ? 'graded' : 'unavailable';
    await Answer.updateOne({ _id: answer._id, gradingStatus: 'pending' }, { $set: { evaluation, gradingStatus } });
  })().finally(() => jobs.delete(id));
  jobs.set(id, job);
  return job;
}

export async function gradedAnswers(interviewId, interview) {
  const read = () => Answer.find({ interviewId }).populate('questionId');
  const answers = await read();
  const pending = answers.filter(a => a.gradingStatus === 'pending');
  if (!pending.length) return answers;
  await Promise.all(pending.map(a => gradeAnswer(a, a.questionId, interview)));
  return read();
}
