import express from 'express';
import {
  getAdminStats,
  getUsersList,
  updateUserRole,
  getPromptTemplates,
  updatePromptTemplates,
  getInterviewLogs,
  getPaymentsList,
  getFeedbackList,
  getSystemLogs,
  getQuestionTemplates,
  createQuestionTemplate,
  deleteQuestionTemplate,
  getFeatureFlags,
  updateFeatureFlags,
  toggleUserStatus,
  grantCredits,
} from '../controllers/adminController.js';
import { protect, restrictTo } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);
router.use(restrictTo('admin'));

router.get('/stats', getAdminStats);
router.get('/users', getUsersList);
router.patch('/users/role', updateUserRole);
router.patch('/users/status', toggleUserStatus);
router.patch('/users/credits', grantCredits);
router.get('/prompts', getPromptTemplates);
router.put('/prompts', updatePromptTemplates);
router.get('/interview-logs', getInterviewLogs);


router.get('/payments', getPaymentsList);
router.get('/feedback', getFeedbackList);
router.get('/logs', getSystemLogs);

router.get('/question-templates', getQuestionTemplates);
router.post('/question-templates', createQuestionTemplate);
router.delete('/question-templates/:templateId', deleteQuestionTemplate);

router.get('/feature-flags', getFeatureFlags);
router.patch('/feature-flags', updateFeatureFlags);

export default router;
