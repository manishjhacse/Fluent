import { validateObjectId } from '../middleware/validator.js';
import express from 'express';
import {
  getDashboardData,
  addTodo, updateTodo, deleteTodo,
  getUserNotifications,
  markNotificationRead,
  getAchievements,
  getLeaderboard,
} from '../controllers/analyticsController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/dashboard', getDashboardData);
router.post('/todos', addTodo);
router.patch('/todos/:id', validateObjectId(), updateTodo);
router.delete('/todos/:id', validateObjectId(), deleteTodo);
router.get('/notifications', getUserNotifications);
router.patch('/notifications/:id/read', markNotificationRead);
router.get('/achievements', getAchievements);
router.get('/leaderboard', getLeaderboard);

export default router;
