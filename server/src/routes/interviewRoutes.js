import express from 'express';
import {
  createInterview,
  runCode,
  startInterview,
  sessionClock,
  submitAnswer,
  endInterview,
  getInterviewHistory,
  getInterviewReport,
  getSharedReport,
} from '../controllers/interviewController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validateInterviewSetup, validateObjectId } from '../middleware/validator.js';

const router = express.Router();

// Public route — no auth required for shared reports
router.get('/share/:token', getSharedReport);

router.use(protect);

router.post('/', validateInterviewSetup, createInterview);
router.post('/create', validateInterviewSetup, createInterview);
router.post('/run-code', validateObjectId('interviewId'), validateObjectId('questionId'), runCode);
router.post('/:id/clock', validateObjectId('id'), sessionClock);
router.post('/:id/start', validateObjectId('id'), startInterview);
router.post('/:id/submit-answer', validateObjectId('id'), validateObjectId('questionId'), submitAnswer);
router.post('/:id/end', validateObjectId('id'), endInterview);
router.get('/history', getInterviewHistory);
router.get('/:id/report', validateObjectId('id'), getInterviewReport);

export default router;
