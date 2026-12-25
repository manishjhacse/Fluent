import { validateObjectId } from '../middleware/validator.js';
import express from 'express';
import {
  uploadResume,
  getResumes,
  getLatestResume,
  getResumeStatus,
  deleteResume,
  downloadResume,
  upload,
} from '../controllers/resumeController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.post('/upload', upload.single('resume'), uploadResume);
router.get('/', getResumes);
router.get('/latest', getLatestResume);
router.get('/:id/download', validateObjectId(), downloadResume);
router.get('/:id/status', getResumeStatus);   // ← new: poll AI parse progress
router.delete('/:id', deleteResume);

export default router;
