import User from '../models/User.js';
import Subscription from '../models/Subscription.js';
import Payment from '../models/Payment.js';
import Interview from '../models/Interview.js';
import AdminSettings from '../models/AdminSettings.js';
import Feedback from '../models/Feedback.js';
import SystemLog from '../models/SystemLog.js';
import CustomError from '../utils/CustomError.js';
import { catchAsync } from '../middleware/errorHandler.js';

export const getAdminStats = catchAsync(async (req, res, next) => {
  // 1) Totals counts
  const totalUsers = await User.countDocuments({ role: 'student' });
  const totalInterviews = await Interview.countDocuments();
  const successfulPayments = await Payment.find({ status: 'success', planType: { $ne: 'demo' } });
  
  // Calculate total revenue
  const totalRevenue = successfulPayments.reduce((sum, pay) => sum + pay.amount, 0);

  const totalSubscribers = new Set(successfulPayments.map(p => String(p.userId))).size;
  const planStats = {
    purchases: successfulPayments.length,
    credits: successfulPayments.reduce((sum, p) => sum + (p.credits || 0), 0),
  };
  const revenueTimeline = await Payment.aggregate([
    { $match: { status: 'success', planType: { $ne: 'demo' } } },
    { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$createdAt', timezone: 'Asia/Kolkata' } },
      revenue: { $sum: '$amount' }, buyers: { $addToSet: '$userId' } } },
    { $sort: { _id: 1 } },
    { $project: { name: '$_id', revenue: 1, users: { $size: '$buyers' } } },
  ]);

  res.status(200).json({
    status: 'success',
    data: {
      stats: {
        totalUsers,
        totalInterviews,
        totalRevenue,
        totalSubscribers,
      },
      planStats,
      revenueTimeline,
    }
  });
});

export const getUsersList = catchAsync(async (req, res, next) => {
  const users = await User.find({}).select('-password -refreshToken').sort({ createdAt: -1 });

  // Map users with their active plans
  const enrichedUsers = [];
  for (let u of users) {
    const sub = await Subscription.findOne({ userId: u._id });
    enrichedUsers.push({
      _id: u._id,
      name: u.name,
      email: u.email,
      role: u.role,
      isEmailVerified: u.isEmailVerified,
      isActive: u.isActive,
      createdAt: u.createdAt,
      credits: sub ? sub.creditsRemaining : 0,
    });
  }

  res.status(200).json({
    status: 'success',
    results: enrichedUsers.length,
    data: {
      users: enrichedUsers
    }
  });
});

export const updateUserRole = catchAsync(async (req, res, next) => {
  const { userId, role } = req.body;

  if (!['student', 'admin'].includes(role)) {
    return next(new CustomError('Invalid role specified.', 400));
  }

  const user = await User.findByIdAndUpdate(userId, { role }, { new: true });
  if (!user) {
    return next(new CustomError('User not found.', 404));
  }

  res.status(200).json({
    status: 'success',
    message: `User role updated to ${role}.`,
    data: {
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    }
  });
});

export const getPromptTemplates = catchAsync(async (req, res, next) => {
  let settings = await AdminSettings.findOne({ key: 'system_config' });
  if (!settings) {
    settings = await AdminSettings.create({ key: 'system_config' });
  }

  res.status(200).json({
    status: 'success',
    data: {
      promptTemplates: settings.promptTemplates
    }
  });
});

export const updatePromptTemplates = catchAsync(async (req, res, next) => {
  const { resumeParserPrompt, questionGeneratorPrompt, answerEvaluatorPrompt, reportGeneratorPrompt } = req.body;

  let settings = await AdminSettings.findOne({ key: 'system_config' });
  if (!settings) {
    settings = new AdminSettings({ key: 'system_config' });
  }

  if (resumeParserPrompt !== undefined) settings.promptTemplates.resumeParserPrompt = resumeParserPrompt;
  if (questionGeneratorPrompt !== undefined) settings.promptTemplates.questionGeneratorPrompt = questionGeneratorPrompt;
  if (answerEvaluatorPrompt !== undefined) settings.promptTemplates.answerEvaluatorPrompt = answerEvaluatorPrompt;
  if (reportGeneratorPrompt !== undefined) settings.promptTemplates.reportGeneratorPrompt = reportGeneratorPrompt;

  await settings.save();

  res.status(200).json({
    status: 'success',
    message: 'AI Prompt templates updated successfully.',
    data: {
      promptTemplates: settings.promptTemplates
    }
  });
});

export const getInterviewLogs = catchAsync(async (req, res, next) => {
  const logs = await Interview.find({})
    .populate('userId', 'name email')
    .sort({ createdAt: -1 })
    .limit(50);

  res.status(200).json({
    status: 'success',
    results: logs.length,
    data: {
      logs
    }
  });
});

export const getPaymentsList = catchAsync(async (req, res, next) => {
  const payments = await Payment.find({}).select('-razorpaySignature -gatewayKeyId')
    .populate('userId', 'name email')
    .sort({ createdAt: -1 });

  res.status(200).json({
    status: 'success',
    results: payments.length,
    data: { payments }
  });
});

export const getFeedbackList = catchAsync(async (req, res, next) => {
  const feedbacks = await Feedback.find({})
    .populate('userId', 'name email')
    .sort({ createdAt: -1 });

  res.status(200).json({
    status: 'success',
    results: feedbacks.length,
    data: { feedbacks }
  });
});

export const getSystemLogs = catchAsync(async (req, res, next) => {
  const logs = await SystemLog.find({}).sort({ createdAt: -1 }).limit(100);
  res.status(200).json({
    status: 'success',
    results: logs.length,
    data: { logs }
  });
});

export const getQuestionTemplates = catchAsync(async (req, res, next) => {
  let settings = await AdminSettings.findOne({ key: 'system_config' });
  if (!settings) {
    settings = await AdminSettings.create({ key: 'system_config' });
  }

  res.status(200).json({
    status: 'success',
    results: settings.questionTemplates.length,
    data: { questionTemplates: settings.questionTemplates }
  });
});

export const createQuestionTemplate = catchAsync(async (req, res, next) => {
  const { role, type, difficulty, text, expectedTopics, codeSnippet } = req.body;

  let settings = await AdminSettings.findOne({ key: 'system_config' });
  if (!settings) {
    settings = new AdminSettings({ key: 'system_config' });
  }

  settings.questionTemplates.push({ role, type, difficulty, text, expectedTopics, codeSnippet });
  await settings.save();

  res.status(201).json({
    status: 'success',
    message: 'Question template added.',
    data: { questionTemplates: settings.questionTemplates }
  });
});

export const deleteQuestionTemplate = catchAsync(async (req, res, next) => {
  const { templateId } = req.params;

  let settings = await AdminSettings.findOne({ key: 'system_config' });
  if (!settings) {
    return next(new CustomError('Settings not found.', 404));
  }

  settings.questionTemplates = settings.questionTemplates.filter(t => t._id.toString() !== templateId);
  await settings.save();

  res.status(200).json({
    status: 'success',
    message: 'Question template deleted.',
    data: { questionTemplates: settings.questionTemplates }
  });
});

export const getFeatureFlags = catchAsync(async (req, res, next) => {
  let settings = await AdminSettings.findOne({ key: 'system_config' });
  if (!settings) {
    settings = await AdminSettings.create({ key: 'system_config' });
  }

  res.status(200).json({
    status: 'success',
    data: { featureFlags: settings.featureFlags }
  });
});

export const updateFeatureFlags = catchAsync(async (req, res, next) => {
  const { enableAIInterviews, enablePublicRegistration, enablePremiumPlans, enableMaintenanceMode } = req.body;

  let settings = await AdminSettings.findOne({ key: 'system_config' });
  if (!settings) {
    settings = new AdminSettings({ key: 'system_config' });
  }

  if (enableAIInterviews !== undefined) settings.featureFlags.enableAIInterviews = enableAIInterviews;
  if (enablePublicRegistration !== undefined) settings.featureFlags.enablePublicRegistration = enablePublicRegistration;
  if (enablePremiumPlans !== undefined) settings.featureFlags.enablePremiumPlans = enablePremiumPlans;
  if (enableMaintenanceMode !== undefined) settings.featureFlags.enableMaintenanceMode = enableMaintenanceMode;

  await settings.save();

  res.status(200).json({
    status: 'success',
    message: 'Feature flags updated successfully.',
    data: { featureFlags: settings.featureFlags }
  });
});

export const toggleUserStatus = catchAsync(async (req, res, next) => {
  const { userId } = req.body;

  const user = await User.findById(userId);
  if (!user) return next(new CustomError('User not found.', 404));

  if (user._id.toString() === req.user._id.toString()) {
    return next(new CustomError('You cannot ban yourself.', 400));
  }

  user.isActive = !user.isActive;
  await user.save();

  res.status(200).json({
    status: 'success',
    message: `User has been ${user.isActive ? 'unbanned' : 'banned'} successfully.`,
    data: {
      user: {
        _id: user._id,
        isActive: user.isActive,
      }
    }
  });
});

export const grantCredits = catchAsync(async (req, res, next) => {
  const { userId, credits } = req.body;

  if (!Number.isSafeInteger(credits) || credits < 1 || credits > 10000 || typeof userId !== 'string') {
    throw new CustomError('Invalid user or credit quantity.', 400);
  }
  const sub = await Subscription.findOneAndUpdate({ userId }, { $inc: { creditsRemaining: credits } }, { new: true });
  if (!sub) throw new CustomError('Credit account not found.', 404);

  res.status(200).json({
    status: 'success',
    message: `Granted ${credits} credits to the user.`,
    data: {
      subscription: sub
    }
  });
});
