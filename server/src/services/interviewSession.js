import Interview from '../models/Interview.js';
import Answer from '../models/Answer.js';
import AIService from './AIService.js';
import CustomError from '../utils/CustomError.js';

export function clockState(session, now = Date.now()) {
  const remainingMs = Math.max(0, +session.expiresAt - (session.pausedAt ? +session.pausedAt : now));
  return { serverNow: now, remainingMs, paused: !!session.pausedAt, status: session.status };
}

export function checkActive(session) {
  if (session.status !== 'active') throw new CustomError('Interview session is not active.', 400);
  if (session.pausedAt) throw new CustomError('Resume the session first.', 409);
  if (session.expiresAt && clockState(session).remainingMs === 0) throw new CustomError('Interview time expired.', 410);
}

// Compare-and-set so duplicate starts and resume clicks cannot add time.
export async function startClock(session, now = new Date()) {
  if (session.status === 'completed' || session.expiresAt) return session;
  const startedAt = session.startedAt || (session.status === 'pending' ? now : session.createdAt);
  const filter = { _id: session._id, userId: session.userId };
  return await Interview.findOneAndUpdate(
    { ...filter, status: session.status, expiresAt: null },
    { $set: { status: 'active', startedAt, expiresAt: new Date(+startedAt + session.duration * 60000) } },
    { new: true }
  ) || Interview.findOne(filter);
}

export async function changeClock(session, action, now = new Date()) {
  if (session.status !== 'active' || action === 'sync') return session;
  const { pausedAt, expiresAt } = session;
  if (action === 'pause' && (pausedAt || expiresAt <= now)) return session;
  if (action === 'resume' && !pausedAt) return session;
  const filter = { _id: session._id, userId: session.userId };
  const changes = action === 'pause' ? { pausedAt: now }
    : { pausedAt: null, expiresAt: new Date(+expiresAt + (+now - +pausedAt)) };
  return await Interview.findOneAndUpdate(
    { ...filter, status: 'active', expiresAt, pausedAt: pausedAt || null },
    { $set: changes }, { new: true }
  ) || Interview.findOne(filter);
}

// Pending status is durable. The map only coalesces work within this process.
const jobs = new Map();
export function gradeAnswer(answer, question, role) {
  const id = String(answer._id);
  if (jobs.has(id)) return jobs.get(id);
  const job = (async () => {
    let evaluation;
    try {
      evaluation = await AIService.evaluateAnswer({
        role, questionText: question.text, expectedTopics: question.expectedTopics,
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

export async function gradedAnswers(interviewId, role) {
  const read = () => Answer.find({ interviewId }).populate('questionId');
  const answers = await read();
  const pending = answers.filter(a => a.gradingStatus === 'pending');
  if (!pending.length) return answers;
  await Promise.all(pending.map(a => gradeAnswer(a, a.questionId, role)));
  return read();
}
