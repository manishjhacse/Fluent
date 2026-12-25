import { expireSessions, includeStoppedResults } from '../services/interviewSession.js';
import Analytics from '../models/Analytics.js';
import Resume from '../models/Resume.js';
import Interview from '../models/Interview.js';
import Report from '../models/Report.js';
import Profile from '../models/Profile.js';
import User from '../models/User.js';
import Achievement from '../models/Achievement.js';
import Notification from '../models/Notification.js';
import CustomError from '../utils/CustomError.js';
import { catchAsync } from '../middleware/errorHandler.js';

export const getDashboardData = catchAsync(async (req, res, next) => {
  await expireSessions(req.user._id);
  // 1) Find user analytics
  let analytics = await Analytics.findOne({ userId: req.user._id });
  if (!analytics) {
    // Lazy initialize if not present
    analytics = await Analytics.create({
      userId: req.user._id,
      totalInterviews: 0,
      practiceHours: 0,
      averageScore: 0,
      highestScore: 0,
      lowestScore: 0,
      interviewStreak: 0,
    });
  }

  // 2) Get latest resume details
  const latestResume = await Resume.findOne({ userId: req.user._id }).sort({ createdAt: -1 });
  const resumeScore = latestResume ? latestResume.score : 0;

  // Count completions even while a report is pending. $avg skips nulls but includes zeros.
  const [{ recentInterviews, ongoing, totals }] = await Interview.aggregate([
    { $match: { userId: req.user._id } },
    { $lookup: {
      from: Report.collection.name,
      let: { sessionId: '$_id' },
      pipeline: [
        { $match: { userId: req.user._id, $expr: { $eq: ['$interviewId', '$$sessionId'] } } },
        { $project: { _id: 0, overallScore: 1 } },
      ],
      as: 'report',
    } },
    { $set: { overallScore: { $ifNull: [{ $first: '$report.overallScore' }, null] } } },
    { $unset: 'report' },
    { $facet: {
      ongoing: [{ $match: { status: 'active' } }, { $sort: { expiresAt: 1 } }, { $project: { role: 1, expiresAt: 1, status: 1 } }],
      recentInterviews: [{ $sort: { createdAt: -1 } }, { $limit: 5 }],
      totals: [
        { $match: { status: 'completed' } },
        { $group: { _id: null, count: { $sum: 1 }, average: { $avg: '$overallScore' } } },
      ],
    } },
  ]);

  await includeStoppedResults(recentInterviews);
  // 4) Identify weaknesses to recommend practice areas
  const recommendedPracticeAreas = [];
  const sortedSkills = [...(analytics.skillsTracking || [])].sort((a, b) => a.level - b.level);
  
  // Recommend the 3 lowest scoring skills
  sortedSkills.slice(0, 3).forEach(s => {
    recommendedPracticeAreas.push({
      topic: s.skill,
      score: s.level,
      recommendation: s.level < 40 ? 'Critical priority mock recommended' : 'Practice basic conceptual questions',
    });
  });

  // Default recommendations if no data
  if (recommendedPracticeAreas.length === 0) {
    recommendedPracticeAreas.push(
      { topic: 'React & JavaScript', score: 30, recommendation: 'Try a Frontend Mock' },
      { topic: 'STAR Behavioral Method', score: 40, recommendation: 'Try a Behavioral/HR Mock' },
      { topic: 'System Design Scaling', score: 20, recommendation: 'Read architectural pattern tutorials' }
    );
  }

  // Get accomplishments
  const achievements = await Achievement.find({ userId: req.user._id });

  res.status(200).json({
    status: 'success',
    data: {
      summary: {
        practiceStreak: analytics.interviewStreak || 0,
        resumeScore,
        averageScore: Math.round(totals[0]?.average ?? 0),
        practiceHours: analytics.practiceHours || 0,
        totalInterviews: totals[0]?.count ?? 0,
      },
      skillsTracking: analytics.skillsTracking,
      weeklyProgress: analytics.weeklyProgress,
      monthlyProgress: analytics.monthlyProgress,
      recentInterviews, ongoing, serverNow: Date.now(),
      recommendedPracticeAreas,
      todos: analytics.todos,
      achievements,
    }
  });
});

async function changeTodos(req, res, update, taskId) {
  const filter = { userId: req.user._id };
  if (taskId) filter['todos._id'] = taskId;
  const result = await Analytics.findOneAndUpdate(filter, update, {
    new: true, runValidators: true, projection: { todos: 1 },
  });
  if (!result) throw new CustomError('Task list or task not found.', 404);
  res.status(taskId ? 200 : 201).json({ status: 'success', data: { todos: result.todos } });
}

export const addTodo = catchAsync(async (req, res) => {
  const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
  if (!title || title.length > 200) throw new CustomError('Enter a task of up to 200 characters.', 400);
  await changeTodos(req, res, { $push: { todos: { title, isCompleted: false } } });
});

export const updateTodo = catchAsync(async (req, res) => {
  const isCompleted = req.body?.isCompleted;
  if (typeof isCompleted !== 'boolean') throw new CustomError('Invalid task status.', 400);
  await changeTodos(req, res, { $set: { 'todos.$.isCompleted': isCompleted } }, req.params.id);
});

export const deleteTodo = catchAsync(async (req, res) => {
  await changeTodos(req, res, { $pull: { todos: { _id: req.params.id } } }, req.params.id);
});

export const getUserNotifications = catchAsync(async (req, res, next) => {
  const notifications = await Notification.find({ userId: req.user._id }).sort({ createdAt: -1 });

  const mappedNotifications = notifications.map(n => ({
    _id: n._id,
    userId: n.userId,
    title: n.title,
    message: n.message,
    type: n.type,
    isRead: n.isRead,
    read: n.isRead,
    createdAt: n.createdAt,
    updatedAt: n.updatedAt,
  }));

  res.status(200).json({
    status: 'success',
    results: notifications.length,
    data: {
      notifications: mappedNotifications
    }
  });
});

export const markNotificationRead = catchAsync(async (req, res, next) => {
  const { id } = req.params;

  const notification = await Notification.findOneAndUpdate(
    { _id: id, userId: req.user._id },
    { isRead: true },
    { new: true }
  );

  if (!notification) {
    return next(new CustomError('Notification not found.', 404));
  }

  res.status(200).json({
    status: 'success',
    data: {
      notification
    }
  });
});

export const getAchievements = catchAsync(async (req, res, next) => {
  const achievements = await Achievement.find({ userId: req.user._id }).sort({ unlockedAt: -1 });

  res.status(200).json({
    status: 'success',
    results: achievements.length,
    data: {
      achievements
    }
  });
});

export const getLeaderboard = catchAsync(async (req, res) => {
  const [analyticsDocs, achievementsAgg, profiles] = await Promise.all([
    Analytics.find({ totalInterviews: { $gt: 0 } })
      .populate('userId', 'name role isActive')
      .sort({ averageScore: -1, totalInterviews: -1 })
      .limit(25)
      .lean(),
    Achievement.aggregate([
      { $group: { _id: '$userId', count: { $sum: 1 } } },
    ]),
    Profile.find({}).select('userId currentRole').lean(),
  ]);

  const badgeMap = new Map(achievementsAgg.map((a) => [a._id.toString(), a.count]));
  const roleMap = new Map(profiles.map((p) => [p.userId.toString(), p.currentRole]));

  const rankings = analyticsDocs
    .filter((a) => a.userId && a.userId.isActive !== false)
    .map((a) => {
      const uid = a.userId._id.toString();
      return {
        userId: uid,
        name: a.userId.name || 'Candidate',
        role: roleMap.get(uid) || 'Software Engineer',
        score: a.averageScore || 0,
        interviews: a.totalInterviews || 0,
        badges: badgeMap.get(uid) || 0,
        isCurrentUser: uid === req.user._id.toString(),
      };
    });

  // Ensure current user always appears on leaderboard even before first completed interview
  const currentUid = req.user._id.toString();
  if (!rankings.some((r) => r.isCurrentUser)) {
    const myAnalytics = await Analytics.findOne({ userId: req.user._id }).lean();
    rankings.push({
      userId: currentUid,
      name: req.user.name || 'You',
      role: roleMap.get(currentUid) || 'Candidate',
      score: myAnalytics?.averageScore || 0,
      interviews: myAnalytics?.totalInterviews || 0,
      badges: badgeMap.get(currentUid) || 0,
      isCurrentUser: true,
    });
  }

  rankings.sort((a, b) => b.score - a.score || b.interviews - a.interviews);
  const leaderboard = rankings.map((entry, idx) => ({ ...entry, rank: idx + 1 }));

  res.status(200).json({
    status: 'success',
    results: leaderboard.length,
    data: { leaderboard },
  });
});
