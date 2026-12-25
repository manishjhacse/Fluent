import { candidateContext } from '../services/interviewProfile.js';
import { fallbackQuestion, sessionSize, sessionMinutes } from '../services/questionPlan.js';
import { debit, restore, interviewPrice } from '../services/credits.js';
import { publicFields, publicReport } from '../services/publicReport.js';
import { startClock, expireSessions, getMaxQuestions, includeStoppedResults, stoppedResult, clockState, checkActive, gradeAnswer, gradedAnswers } from '../services/interviewSession.js';
import Interview from '../models/Interview.js';
import Question from '../models/Question.js';
import Answer from '../models/Answer.js';
import Report from '../models/Report.js';

import Analytics from '../models/Analytics.js';
import Resume from '../models/Resume.js';
import Achievement from '../models/Achievement.js';
import Notification from '../models/Notification.js';
import Profile from '../models/Profile.js';
import Skill from '../models/Skill.js';
import AdminSettings from '../models/AdminSettings.js';
import AIService from '../services/AIService.js';
import CustomError from '../utils/CustomError.js';
import { catchAsync } from '../middleware/errorHandler.js';
import crypto from 'crypto';

// Preserve the original limit when resuming sessions created before the new format.

async function interviewContext(userId, resumeId, role) {
  const query = resumeId ? { _id: resumeId, userId } : { userId, parseStatus: 'done' };
  const [resume, profile, skills] = await Promise.all([
    resumeId === 'none' ? null : Resume.findOne(query).sort({ createdAt: -1 })
      .select('skills experience projects +interviewSummary').lean(),
    Profile.findOne({ userId }).select('projects experience').lean(),
    Skill.find({ userId }).select('name').lean(),
  ]);
  return { selectedResumeId: resume?._id || null, candidate: candidateContext(resume, profile, skills.map(s => s.name), role) };
}

const computeGrade = (score) => {
  if (score >= 92) return 'A+';
  if (score >= 85) return 'A';
  if (score >= 75) return 'B+';
  if (score >= 65) return 'B';
  if (score >= 55) return 'C';
  if (score >= 45) return 'D';
  return 'F';
};

const computePerformanceLevel = (score) => {
  if (score >= 90) return 'Exceptional Performance';
  if (score >= 80) return 'Strong Performance';
  if (score >= 68) return 'Proficient Performance';
  if (score >= 50) return 'Developing';
  return 'Needs Focus';
};

const computeHireability = (score) => {
  if (score >= 85) return 'Strong Hire';
  if (score >= 70) return 'Recommended';
  if (score >= 55) return 'Consider';
  return 'Not Recommended';
};

const formatAnswerResponse = (ans) => {
  const obj = typeof ans.toObject === 'function' ? ans.toObject() : { ...ans };
  return {
    ...obj,
    question: obj.questionId?.text || obj.question || '',
    score: obj.evaluation?.score ?? null,
    idealAnswer: obj.evaluation?.suggestedAnswer || obj.evaluation?.suggestedCode || '',
    aiEvaluation: obj.evaluation?.feedback || '',
  };
};

function summarizeAnswers(answers) {
  const scored = answers.filter(a => !a.isSkipped && Number.isFinite(a.evaluation?.score));
  const average = key => {
    const values = scored.map(a => a.evaluation[key]).filter(Number.isFinite);
    return values.length ? Math.round(values.reduce((sum, n) => sum + n, 0) / values.length) : 0;
  };
  return {
    overallScore: average('score'),
    technicalScore: average('technicalAccuracy'),
    communicationScore: average('communication'),
    confidenceScore: average('confidence'),
    grammarScore: average('grammar'),
    clarityScore: average('clarity'),
    problemSolvingScore: average('problemSolving'),
    weakAreas: [...new Set(scored.flatMap(a => a.evaluation.weaknesses || []))].slice(0, 5),
    strongAreas: [...new Set(scored.flatMap(a => a.evaluation.strengths || []))].slice(0, 5),
    aiSummary: scored.length
      ? `AI summary unavailable. Scores reflect ${scored.length} evaluated answers.`
      : 'No scored answers were available. The displayed zeros indicate missing results.',
  };
}

// Use the same marks in reports and analytics, even if the narrative model disagrees.
function scoreFromAnswers(answers) {
  const { overallScore, technicalScore, communicationScore, confidenceScore, grammarScore, clarityScore, problemSolvingScore } = summarizeAnswers(answers);
  const excluded = answers.filter(a => !a.isSkipped && !Number.isFinite(a.evaluation?.score)).length;
  const graded = answers.length - excluded;
  const earned = answers.reduce((sum, a) => sum + (a.isSkipped ? 0 : a.evaluation?.score ?? 0), 0);
  return {
    overallScore: graded ? Math.round(earned / graded) : overallScore,
    technicalScore, communicationScore, confidenceScore, grammarScore, clarityScore, problemSolvingScore,
  };
}

const formatReportResponse = (reportDoc, answers = [], totalQuestionsCount = 0) => {
  const obj = typeof reportDoc.toObject === 'function' ? reportDoc.toObject() : { ...reportDoc };
  const overall = obj.overallScore ?? 0;

  const voiceAnswers = answers.filter(
    (a) => a.speechConfidence != null || a.pausesCount != null || a.speechDuration != null
  );
  const avgConfidence = voiceAnswers.length > 0
    ? Math.round(
        voiceAnswers.reduce((s, a) => s + (a.speechConfidence || 0), 0) /
          Math.max(1, voiceAnswers.filter((a) => a.speechConfidence != null).length)
      )
    : null;
  const avgPauses = voiceAnswers.length > 0
    ? Number(
        (
          voiceAnswers.reduce((s, a) => s + (a.pausesCount || 0), 0) /
          voiceAnswers.length
        ).toFixed(1)
      )
    : null;
  const totalSpeechDuration = voiceAnswers.length > 0
    ? Math.round(voiceAnswers.reduce((s, a) => s + (a.speechDuration || 0), 0))
    : null;

  const skills = [
    { name: 'Technical', score: obj.technicalScore ?? overall },
    { name: 'Communication', score: obj.communicationScore ?? overall },
    { name: 'Confidence', score: obj.confidenceScore ?? overall },
    { name: 'Problem Solving', score: obj.problemSolvingScore ?? overall },
    { name: 'Clarity', score: obj.clarityScore ?? overall },
  ];

  const answeredCount = answers.filter((a) => !a.isSkipped).length;
  const totalQ = totalQuestionsCount || Math.max(answers.length, 1);

  return {
    ...obj,
    type: obj.interviewType,
    grade: obj.grade || computeGrade(overall),
    performanceLevel: obj.performanceLevel || computePerformanceLevel(overall),
    hireability: obj.hireability || computeHireability(overall),
    totalQuestions: totalQ,
    answeredQuestions: answeredCount,
    skills,
    strengths: obj.strongAreas || [],
    improvements: (obj.improvementSuggestions && obj.improvementSuggestions.length > 0)
      ? obj.improvementSuggestions
      : (obj.weakAreas || []),
    summary: obj.aiSummary || obj.answerQuality || '',
    behaviorInsights: voiceAnswers.length > 0
      ? {
          averageSpeechConfidence: avgConfidence,
          averagePauses: avgPauses,
          totalSpeechDuration,
        }
      : null,
  };
};

// ─── CREATE INTERVIEW ────────────────────────────────────────────────────────

export const createInterview = catchAsync(async (req, res, next) => {
  const { role, experienceLevel, difficulty, type, companyType, resumeId, voiceEnabled } = req.body;

  if (!['coding', 'hybrid', 'conceptual'].includes(type)) throw new CustomError('Choose a supported interview format.', 400);
  const duration = sessionMinutes[difficulty];
  const cost = interviewPrice(difficulty, duration);
  const settings = await AdminSettings.findOne({ key: 'system_config' });
  if (settings?.featureFlags?.enableMaintenanceMode) {
    return next(new CustomError('Interview Arena is currently undergoing maintenance. Please try again shortly.', 503));
  }
  if (settings?.featureFlags?.enableAIInterviews === false) {
    return next(new CustomError('AI interviews are currently disabled by administrator.', 403));
  }

  const { candidate, selectedResumeId } = await interviewContext(req.user._id, resumeId, role);
  const resolvedCompanyType = companyType || 'General';

  const interview = new Interview({
    userId: req.user._id,
    resumeId: selectedResumeId,
    voiceEnabled: voiceEnabled === true,
    role,
    experienceLevel,
    difficulty,
    type,
    companyType: resolvedCompanyType,
    duration,
    questionCount: sessionSize(type, difficulty),
    status: 'pending',
  });

  await interview.validate();
  await debit(req.user._id, cost);
  let savedQ;
  try {
    const maxQuestions = getMaxQuestions(interview);
    const firstQuestion = await askQuestion({
      role, experienceLevel, difficulty, type, companyType: resolvedCompanyType,
      ...candidate, previousQuestionsAndAnswers: [],
      countIndex: 0, totalQuestions: maxQuestions,
    });
    const firstName = req.user.name?.trim().split(/\s+/)[0];
    if (firstName) firstQuestion.text = 'Hi ' + firstName + '. ' + firstQuestion.text;

    savedQ = await Question.create({
      interviewId: interview._id,
      text: firstQuestion.text,
      stage: firstQuestion.stage,
      type: firstQuestion.type || 'conceptual',
      expectedTopics: firstQuestion.expectedTopics || [],
      codeSnippet: firstQuestion.codeSnippet || '',
      codeLanguage: firstQuestion.codeLanguage || '',
      testCases: firstQuestion.testCases || [],
      order: 1,
      difficulty,
    });

    await interview.save();
  } catch (error) {
    await restore(req.user._id, cost);
    if (savedQ) await Question.deleteOne({ _id: savedQ._id });
    throw error;
  }

  await Notification.create({
    userId: req.user._id,
    title: 'Interview Started',
    message: `Mock interview for "${role}" created. ${cost} credits used.`,
    type: 'info',
  }).catch(() => {});

  res.status(201).json({
    status: 'success',
    data: {
      interview,
      questions: [{
        _id: savedQ._id,
        text: savedQ.text,
        stage: savedQ.stage,
        type: savedQ.type,
        codeSnippet: savedQ.codeSnippet,
        codeLanguage: savedQ.codeLanguage,
        testCases: savedQ.testCases.map(tc => ({ input: tc.input, isHidden: tc.isHidden })),
        order: savedQ.order,
      }],
    },
  });
});

// ─── START INTERVIEW ─────────────────────────────────────────────────────────

export const startInterview = catchAsync(async (req, res, next) => {
  const { id } = req.params;
  let interview = await Interview.findOne({ _id: id, userId: req.user._id });
  if (!interview) return next(new CustomError('Interview session not found.', 404));

  interview = await startClock(interview);
  const [questions, answers] = await Promise.all([
    Question.find({ interviewId: id }).sort({ order: 1 }),
    Answer.find({ interviewId: id }),
  ]);
  const max = getMaxQuestions(interview);
  if (interview.status === 'active' && clockState(interview).remainingMs > 0 &&
      interview.currentQuestionIndex < max && questions.length === interview.currentQuestionIndex && answers.length) {
    questions.push(await nextFor(interview, id, req.user._id, max));
  }
  res.status(200).json({ status: 'success', data: { interview, questions, answers, clock: clockState(interview), totalQuestions: max } });
});

export const sessionClock = catchAsync(async (req, res, next) => {
  const action = req.body?.action || 'sync';
  if (action !== 'sync') return next(new CustomError('Invalid clock action.', 400));
  const session = await Interview.findOne({ _id: req.params.id, userId: req.user._id });
  if (!session || session.status === 'pending') return next(new CustomError('Session not started.', 404));
  const updated = await startClock(session);
  res.status(200).json({ status: 'success', data: clockState(updated) });
});

// ─── SUBMIT ANSWER ────────────────────────────────────────────────────────────

async function askQuestion(context) {
  try {
    return await AIService.generateNextQuestion(context);
  } catch (err) {
    console.warn('Using an interview fallback question:', err.message);
    return fallbackQuestion(context);
  }
}

const generations = new Map();
function nextFor(interview, interviewId, userId, maxQuestions) {
  const key = interviewId + ':' + interview.currentQuestionIndex;
  if (!generations.has(key)) {
    generations.set(key, generateNext(interview, interviewId, userId, maxQuestions).finally(() => generations.delete(key)));
  }
  return generations.get(key);
}

async function generateNext(interview, interviewId, userId, maxQuestions) {
    const [{ candidate }, pastQuestions, pastAnswers] = await Promise.all([
      interviewContext(userId, interview.resumeId || 'none', interview.role),
      Question.find({ interviewId }).sort({ order: 1 }),
      Answer.find({ interviewId }),
    ]);

    const previousQA = pastQuestions.map(q => {
      const ans = pastAnswers.find(a => a.questionId.toString() === q._id.toString());
      return {
        question: q.text, topics: q.expectedTopics, isFollowUp: q.isFollowUp,
        answer: ans && !ans.isSkipped ? (q.type === 'coding' ? ans.codeSubmitted : ans.userAnswer) : '',
      };
    });

    const nextQData = await askQuestion({
        role: interview.role,
        experienceLevel: interview.experienceLevel,
        difficulty: interview.difficulty,
        type: interview.type,
        companyType: interview.companyType,
        ...candidate,
        previousQuestionsAndAnswers: previousQA,
        countIndex: interview.currentQuestionIndex,
        totalQuestions: maxQuestions,
    });

    return Question.findOneAndUpdate(
      { interviewId, order: interview.currentQuestionIndex + 1 },
      { $setOnInsert: {
      interviewId,
      text: nextQData.text,
      stage: nextQData.stage,
      isFollowUp: nextQData.isFollowUp === true,
      type: nextQData.type || 'conceptual',
      expectedTopics: nextQData.expectedTopics || [],
      codeSnippet: nextQData.codeSnippet || '',
      codeLanguage: nextQData.codeLanguage || '',
      testCases: nextQData.testCases || [],
      order: interview.currentQuestionIndex + 1,
      difficulty: interview.difficulty,
      } }, { upsert: true, new: true, runValidators: true }
    );
}

export const submitAnswer = catchAsync(async (req, res, next) => {
  const { id: interviewId } = req.params;
  const { questionId, userAnswer, codeSubmitted, codeLanguage, speechConfidence, pausesCount, speechDuration, isSkipped } = req.body;
  if ([userAnswer, codeSubmitted, codeLanguage].some(v => v != null && (typeof v !== 'string' || v.length > 30000)) ||
      (isSkipped != null && typeof isSkipped !== 'boolean') ||
      [speechConfidence, pausesCount, speechDuration].some(v => v != null && (!Number.isFinite(v) || v < 0)) ||
      speechConfidence > 100) throw new CustomError('Invalid answer data.', 400);

  const interview = await Interview.findOne({ _id: interviewId, userId: req.user._id });
  if (!interview) return next(new CustomError('Interview session not found.', 404));
  checkActive(interview);

  const question = await Question.findOne({ _id: questionId, interviewId });
  if (!question) return next(new CustomError('Question not found for this interview.', 404));

  const existingAnswer = await Answer.findOne({ interviewId, questionId });
  if (existingAnswer) {
    return next(new CustomError('An answer has already been submitted for this question.', 400));
  }

  if (question.order !== interview.currentQuestionIndex + 1) return next(new CustomError('Question is no longer current.', 409));
  if (!isSkipped && !(question.type === 'coding' ? codeSubmitted : userAnswer)?.trim()) {
    return next(new CustomError('Please provide an answer.', 400));
  }
  checkActive(interview);
  const answer = await Answer.create({
    interviewId,
    questionId,
    userAnswer: userAnswer || '',
    codeSubmitted: codeSubmitted || '',
    codeLanguage: codeLanguage || '',
    speechConfidence: speechConfidence ?? null,
    pausesCount: pausesCount ?? null,
    speechDuration: speechDuration ?? null,
    isSkipped: !!isSkipped,
    gradingStatus: isSkipped ? 'skipped' : 'pending',
    evaluation: { score: null, feedback: isSkipped ? 'Question skipped.' : 'Evaluation pending.' },
  });
  if (!isSkipped) {
    gradeAnswer(answer, question, interview).catch(err => console.error('Saving evaluation failed:', err.message));
  }

  interview.currentQuestionIndex += 1;
  await interview.save();

  const maxQuestions = getMaxQuestions(interview);
  if (interview.currentQuestionIndex >= maxQuestions) {
    await completeInterview(interview);
  }
  const nextQuestion = interview.status === 'active' && clockState(interview).remainingMs > 0 && !req.body.finish
    ? await nextFor(interview, interviewId, req.user._id, maxQuestions) : null;

  const clock = clockState(interview);
  res.status(200).json({
    status: 'success',
    data: {
      answer, clock,
      currentQuestionIndex: interview.currentQuestionIndex,
      nextQuestion: nextQuestion ? {
        _id: nextQuestion._id,
        text: nextQuestion.text,
        stage: nextQuestion.stage,
        type: nextQuestion.type,
        codeSnippet: nextQuestion.codeSnippet,
        codeLanguage: nextQuestion.codeLanguage,
        testCases: nextQuestion.testCases.map(tc => ({ input: tc.input, isHidden: tc.isHidden })),
        order: nextQuestion.order,
      } : null,
    },
  });
});

// ─── END INTERVIEW ────────────────────────────────────────────────────────────

export const endInterview = catchAsync(async (req, res, next) => {
  const { id: interviewId } = req.params;
  const interview = await Interview.findOne({ _id: interviewId, userId: req.user._id });
  if (!interview) return next(new CustomError('Interview not found.', 404));

  if (interview.status === 'completed') {
    const report = await Report.findOne({ interviewId });
    return res.status(200).json({ status: 'success', data: { report } });
  }

  if (interview.status === 'pending') return next(new CustomError('Session not started.', 409));
  if (interview.status === 'stopped') {
    return res.json({ status: 'success', data: { interview } });
  }
  const expired = !clockState(interview).remainingMs;
  if (expired || interview.currentQuestionIndex < getMaxQuestions(interview)) {
    const stopped = await Interview.findOneAndUpdate(
      { _id: interviewId, userId: req.user._id, status: 'active' },
      { $set: { status: 'stopped', stopReason: expired ? 'expired' : 'early' } }, { new: true }
    );
    return res.json({ status: 'success', data: { interview: stopped } });
  }

  const report = await completeInterview(interview);
  res.status(200).json({ status: 'success', data: { report, interview } });
});

// Finalize on the last submission even if the browser closes before calling /end.
async function completeInterview(interview) {
  const { _id: interviewId, userId } = interview;
  const allottedMs = interview.duration * 60000;
  const usedMs = interview.expiresAt
    ? Math.max(0, allottedMs - clockState(interview).remainingMs)
    : 0;
  const completed = await Interview.findOneAndUpdate(
    { _id: interviewId, status: 'active' }, { $set: { status: 'completed' } }, { new: true }
  );
  if (!completed) throw new CustomError('This interview is no longer active.', 409);
  interview.status = 'completed';
  const answers = await gradedAnswers(interviewId, interview);
  const transcript = answers.map(ans => ({
    questionText: ans.questionId?.text || '',
    userAnswer: ans.userAnswer,
    codeSubmitted: ans.codeSubmitted,
    isSkipped: ans.isSkipped,
    evaluation: ans.evaluation,
  }));

  let reportData;
  try {
    reportData = await AIService.generateReport({
      role: interview.role,
      experienceLevel: interview.experienceLevel,
      type: interview.type,
      transcript,
    });
  } catch (err) {
    console.error('⚠️ [interviewController:endInterview] AI report generation failed. Using fallback calculated report.', err.message);
    
    reportData = summarizeAnswers(answers);
  }

  const shareToken = crypto.randomBytes(16).toString('hex');

  const report = await Report.create({
    interviewId,
    userId,
    role: interview.role,
    experienceLevel: interview.experienceLevel,
    interviewType: interview.type,
    difficulty: interview.difficulty,
    shareToken,
    ...reportData,
    ...scoreFromAnswers(answers),
  });

  // Update Analytics
  let analytics = await Analytics.findOne({ userId });
  if (!analytics) {
    analytics = await Analytics.create({
      userId,
      weeklyProgress: [],
      monthlyProgress: [],
      skillsTracking: [],
    });
  }

  const totalOld = analytics.totalInterviews;
  analytics.totalInterviews += 1;
  analytics.practiceHours = Number(((analytics.practiceHours || 0) + usedMs / 3600000).toFixed(2));
  analytics.averageScore = totalOld === 0
    ? report.overallScore
    : Math.round(((analytics.averageScore * totalOld) + report.overallScore) / analytics.totalInterviews);

  if (!analytics.highestScore || report.overallScore > analytics.highestScore) analytics.highestScore = report.overallScore;
  if (totalOld === 0 || report.overallScore < analytics.lowestScore) analytics.lowestScore = report.overallScore;

  const today = new Date().toDateString();
  const yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1);
  if (analytics.lastInterviewDate) {
    if (analytics.lastInterviewDate.toDateString() === yesterday.toDateString()) analytics.interviewStreak += 1;
    else if (analytics.lastInterviewDate.toDateString() !== today) analytics.interviewStreak = 1;
  } else {
    analytics.interviewStreak = 1;
  }
  analytics.lastInterviewDate = new Date();

  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const currentDay = days[new Date().getDay()];
  const dayEntry = analytics.weeklyProgress.find(d => d.day === currentDay);
  if (dayEntry) {
    dayEntry.score = dayEntry.score === 0 ? report.overallScore : Math.round((dayEntry.score + report.overallScore) / 2);
  } else {
    analytics.weeklyProgress.push({ day: currentDay, score: report.overallScore });
  }

  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const currentMonth = months[new Date().getMonth()];
  const monthEntry = analytics.monthlyProgress.find(m => m.month === currentMonth);
  if (monthEntry) {
    monthEntry.score = monthEntry.score === 0 ? report.overallScore : Math.round((monthEntry.score + report.overallScore) / 2);
  } else {
    analytics.monthlyProgress.push({ month: currentMonth, score: report.overallScore });
  }

  answers.forEach(ans => {
    if (!ans.isSkipped && Number.isFinite(ans.evaluation?.score) && ans.questionId?.expectedTopics) {
      ans.questionId.expectedTopics.forEach(topic => {
        const skillScore = ans.evaluation?.score || 0;
        const existing = analytics.skillsTracking.find(s => s.skill.toLowerCase() === topic.toLowerCase());
        if (existing) {
          existing.level = Math.min(100, Math.round((existing.level * 2 + skillScore) / 3));
          existing.improvement = Math.round(skillScore * 0.1);
          existing.trend.push(existing.level);
          if (existing.trend.length > 10) existing.trend.shift();
        } else {
          analytics.skillsTracking.push({ skill: topic, level: skillScore, improvement: 0, trend: [skillScore] });
        }
      });
    }
  });

  await analytics.save();

  // Achievements
  const existingTitles = (await Achievement.find({ userId })).map(a => a.title);
  const toCreate = [];

  if (!existingTitles.includes('First Step')) {
    toCreate.push({ userId, title: 'First Step', description: 'Completed your first mock interview.', badgeIcon: 'Award' });
  }
  if (report.overallScore >= 90 && !existingTitles.includes('Elite Scholar')) {
    toCreate.push({ userId, title: 'Elite Scholar', description: 'Scored 90%+ on a mock interview.', badgeIcon: 'Trophy' });
  }
  if (analytics?.interviewStreak >= 3 && report.overallScore >= 70 && !existingTitles.includes('Streak Master')) {
    toCreate.push({ userId, title: 'Streak Master', description: '3-day practice streak with high scores.', badgeIcon: 'Zap' });
  }
  const uniqueRoles = await Interview.distinct('role', { userId, status: 'completed' });
  if (uniqueRoles.length >= 3 && !existingTitles.includes('Polymath')) {
    toCreate.push({ userId, title: 'Polymath', description: 'Practiced interviews across 3+ distinct roles.', badgeIcon: 'Star' });
  }

  if (toCreate.length > 0) {
    const newAchievements = await Achievement.insertMany(toCreate);
    await Notification.insertMany(newAchievements.map(a => ({
      userId,
      title: 'Achievement Unlocked! 🏆',
      message: `You earned the "${a.title}" badge!`,
      type: 'success',
    })));
  }

  return report;
}

// ─── GET HISTORY ──────────────────────────────────────────────────────────────

export const getInterviewHistory = catchAsync(async (req, res) => {
  await expireSessions(req.user._id);
  const { page = 1, limit = 10 } = req.query;
  const skip = (Number(page) - 1) * Number(limit);
  const [interviews, total] = await Promise.all([
    Interview.find({ userId: req.user._id }).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)).lean(),
    Interview.countDocuments({ userId: req.user._id }),
  ]);

  const interviewIds = interviews.map((i) => i._id);
  const reports = await Report.find({ interviewId: { $in: interviewIds } })
    .select('interviewId overallScore')
    .lean();
  const scoreMap = new Map(reports.map((r) => [r.interviewId.toString(), r.overallScore]));

  const enriched = interviews.map((i) => ({
    ...i,
    overallScore: scoreMap.get(i._id.toString()) ?? null,
  }));

  await includeStoppedResults(enriched);
  res.status(200).json({ status: 'success', results: enriched.length, total, data: { interviews: enriched, serverNow: Date.now() } });
});

// ─── GET REPORT ───────────────────────────────────────────────────────────────

export const getInterviewReport = catchAsync(async (req, res, next) => {
  const { id } = req.params;
  await expireSessions(req.user._id);
  const interview = await Interview.findById(id);
  if (!interview) {
    return next(new CustomError('Interview session not found.', 404));
  }
  if (interview.userId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    return next(new CustomError('You are not authorized to view this report.', 403));
  }

  if (interview.status === 'stopped') {
    const answers = await gradedAnswers(id, interview);
    const report = {
      status: 'stopped', role: interview.role, stopReason: interview.stopReason,
      ...stoppedResult(interview, answers),
    };
    return res.json({ status: 'success', data: { report, answers: answers.map(formatAnswerResponse) } });
  }

  if (interview.status !== 'completed') {
    return next(new CustomError('Finish the interview before viewing its report.', 409));
  }

  let report = await Report.findOne({ interviewId: id }).populate('userId', 'name');
  const answers = await gradedAnswers(id, interview);
  const totalQuestionsCount = await Question.countDocuments({ interviewId: id });

  if (!report) {
    console.log(`[getInterviewReport] Report not found for interview ${id}. Attempting to generate on-the-fly...`);

    if (answers.length === 0) {
      return next(new CustomError('No answers have been submitted for this interview. Unable to compile report.', 400));
    }

    const transcript = answers.map(ans => ({
      questionText: ans.questionId?.text || '',
      userAnswer: ans.userAnswer,
      codeSubmitted: ans.codeSubmitted,
      isSkipped: ans.isSkipped,
      evaluation: ans.evaluation,
    }));

    let reportData;
    try {
      reportData = await AIService.generateReport({
        role: interview.role,
        experienceLevel: interview.experienceLevel,
        type: interview.type,
        transcript,
      });
    } catch (err) {
      console.error('⚠️ [getInterviewReport] On-the-fly AI report generation failed. Using fallback calculated metrics.', err.message);

      reportData = summarizeAnswers(answers);
    }

    const shareToken = crypto.randomBytes(16).toString('hex');
    report = await Report.create({
      interviewId: id,
      userId: interview.userId,
      role: interview.role,
      experienceLevel: interview.experienceLevel,
      interviewType: interview.type,
      difficulty: interview.difficulty,
      shareToken,
      ...reportData,
      ...scoreFromAnswers(answers),
    });

    // Populate user info for frontend expectations
    report = await Report.findById(report._id).populate('userId', 'name');
  }

  const formattedReport = formatReportResponse(report, answers, totalQuestionsCount);
  formattedReport.difficulty ??= interview.difficulty;
  const formattedAnswers = answers.map(formatAnswerResponse);

  res.status(200).json({ status: 'success', data: { report: formattedReport, answers: formattedAnswers } });
});

// ─── GET SHARED REPORT ────────────────────────────────────────────────────────

export const getSharedReport = catchAsync(async (req, res, next) => {
  res.set({ 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow' });
  const { token } = req.params;
  if (!/^[a-f0-9]{32}$/.test(token)) throw new CustomError('Invalid report link.', 404);
  const report = await Report.findOne({ shareToken: token }).select(publicFields)
    .populate('userId', 'name -_id').lean();
  if (!report) return next(new CustomError('Shared report not found or link expired.', 404));
  const filter = { interviewId: report.interviewId };
  const [answers, questions] = await Promise.all([
    Answer.find(filter).select('isSkipped userAnswer codeSubmitted -_id').lean(),
    Question.find(filter).select('text -_id').lean(),
  ]);
  const result = publicReport(report, [
    ...answers.flatMap(a => [a.userAnswer, a.codeSubmitted]),
    ...questions.map(q => q.text),
  ]);
  result.answeredQuestions = answers.filter(a => !a.isSkipped).length;
  result.totalQuestions = questions.length || answers.length;
  if (Number.isFinite(result.overallScore)) {
    result.grade = computeGrade(result.overallScore);
    result.performanceLevel = computePerformanceLevel(result.overallScore);
    result.hireability = computeHireability(result.overallScore);
  }
  res.status(200).json({ status: 'success', data: { report: result } });
});
