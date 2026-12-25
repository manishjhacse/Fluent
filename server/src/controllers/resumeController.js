import multer from 'multer';
import path from 'path';
import ResumeService from '../services/ResumeService.js';
import Resume from '../models/Resume.js';
import { debit, restore } from '../services/credits.js';
import Notification from '../models/Notification.js';
import CustomError from '../utils/CustomError.js';
import { catchAsync } from '../middleware/errorHandler.js';

// ─── Multer — memory storage ──────────────────────────────────────────────────
export const upload = multer({
  storage: multer.memoryStorage(),
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const allowedMimeTypes = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/msword',
      'application/octet-stream',
    ];
    const allowedExtensions = ['.pdf', '.docx'];

    if (allowedMimeTypes.includes(file.mimetype) && allowedExtensions.includes(ext)) {
      return cb(null, true);
    }
    cb(new CustomError('Invalid file type. Only PDF and DOCX are allowed.', 400), false);
  },
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
});

// ─── POST /resumes/upload ────────────────────────────────────────────────────
// Returns 202 immediately after file upload + text extraction.
// AI parsing runs in the background — poll GET /resumes/:id/status to track.
export const uploadResume = catchAsync(async (req, res, next) => {
  console.log(`\n📥 [ResumeController] New upload request received for User: ${req.user._id}`);
  
  if (!req.file) {
    console.error('❌ [ResumeController] No file was attached to the request.');
    return next(new CustomError('Please attach a resume file.', 400));
  }
  console.log(`ℹ️ [ResumeController] File details - Name: ${req.file.originalname}, Size: ${req.file.size} bytes, Mimetype: ${req.file.mimetype}`);

  const pdf = req.file.originalname.toLowerCase().endsWith('.pdf');
  const header = req.file.buffer.subarray(0, 4).toString('hex');
  if (header !== (pdf ? '25504446' : '504b0304')) throw new CustomError('File contents do not match the selected format.', 400);
  await debit(req.user._id, 1);
  // 2) Upload to ImageKit + extract text (fast, ~1-2s)
  let resume;
  try {
    console.log('🚀 [ResumeController] Handing over to ResumeService.uploadAndExtract...');
    resume = await ResumeService.uploadAndExtract(req.user._id, req.file);
    console.log(`✅ [ResumeController] ResumeService.uploadAndExtract succeeded. Resume DB Document ID: ${resume._id}`);
  } catch (err) {
    console.error('❌ [ResumeController] uploadAndExtract failed:', err.message);
    await restore(req.user._id, 1);
    return next(new CustomError('Resume upload failed. Your credit has been returned.', 500));
  }

  // 4) Notify user
  await Notification.create({
    userId:  req.user._id,
    title:   'Resume Uploaded',
    message: 'Your resume has been uploaded. AI is analysing it in the background — this usually takes 30–60 seconds.',
    type:    'info',
  }).catch(() => {});

  // 5) Kick off background AI parse (no await — fire and forget)
  console.log('🧠 [ResumeController] Initiating background AI parsing...');
  ResumeService.parseInBackground(resume).then(async () => {
    console.log(`✅ [ResumeController] Background parse completed for Resume: ${resume._id}`);
    
    // Send a second notification when done
    const updated = await Resume.findById(resume._id);
    if (updated?.parseStatus === 'done') {
      await Notification.create({
        userId:  req.user._id,
        title:   'Resume Analysed ✓',
        message: `Your resume scored ${updated.score}%. View the full critique in the Resume section.`,
        type:    'success',
      }).catch(() => {});
    } else if (updated?.parseStatus === 'failed') {
      await restore(req.user._id, 1);
      console.error(`❌ [ResumeController] Background parse marked resume status as failed.`);
      await Notification.create({
        userId:  req.user._id,
        title:   'Resume Analysis Failed',
        message: 'Parsing failed. We returned your credit.',
        type:    'error',
      }).catch(() => {});
    }
  }).catch(err => console.error('❌ [ResumeController] Background parse uncaught exception:', err.message));

  // 6) Return 202 immediately — parsing is in progress
  res.status(202).json({
    status:  'processing',
    message: 'Resume uploaded and queued for AI analysis. Poll the status endpoint to track progress.',
    data:    {
      resume: {
        _id:         resume._id,
        fileUrl:     resume.fileUrl,
        parseStatus: resume.parseStatus,
        createdAt:   resume.createdAt,
      },
    },
  });
});

// ─── GET /resumes/:id/status ─────────────────────────────────────────────────
// Poll to check parse progress. Returns parseStatus + full data when done.
export const getResumeStatus = catchAsync(async (req, res, next) => {
  const { id } = req.params;
  const resume = await Resume.findOne({ _id: id, userId: req.user._id });
  if (!resume) return next(new CustomError('Resume not found.', 404));

  res.status(200).json({
    status: 'success',
    data: {
      resume: {
        _id:         resume._id,
        fileUrl:     resume.fileUrl,
        parseStatus: resume.parseStatus,
        parseError:  resume.parseError,
        score:       resume.score,
        skills:      resume.skills,
        createdAt:   resume.createdAt,
        // Full fields only when done
        ...(resume.parseStatus === 'done' ? {
          experience:    resume.experience,
          projects:      resume.projects,
          education:     resume.education,
          strengths:     resume.strengths,
          weaknesses:    resume.weaknesses,
          suggestions:   resume.suggestions,
          extractedText: resume.extractedText,
        } : {}),
      },
    },
  });
});

// ─── GET /resumes ────────────────────────────────────────────────────────────
export const getResumes = catchAsync(async (req, res) => {
  const resumes = await Resume.find({ userId: req.user._id })
    .sort({ createdAt: -1 });

  res.status(200).json({
    status:  'success',
    results: resumes.length,
    data:    { resumes },
  });
});

// ─── GET /resumes/latest ─────────────────────────────────────────────────────
export const getLatestResume = catchAsync(async (req, res) => {
  const resume = await Resume.findOne({ userId: req.user._id })
    .sort({ createdAt: -1 });

  res.status(200).json({
    status: 'success',
    data:   { resume: resume || null },
  });
});

// ─── DELETE /resumes/:id ─────────────────────────────────────────────────────
export const deleteResume = catchAsync(async (req, res, next) => {
  const { id } = req.params;
  const resume = await Resume.findOne({ _id: id, userId: req.user._id });
  if (!resume) return next(new CustomError('Resume not found or not authorised.', 404));

  if (['pending', 'parsing'].includes(resume.parseStatus)) throw new CustomError('Wait until parsing finishes.', 409);
  await ResumeService.deleteFile(resume.publicId);
  await Resume.deleteOne({ _id: id });

  res.status(200).json({ status: 'success', data: null });
});

export const downloadResume = catchAsync(async (req, res) => {
  const file = await Resume.findOne({ _id: req.params.id, userId: req.user._id });
  if (!file) throw new CustomError('Resume not found.', 404);
  res.set('Cache-Control', 'no-store');
  res.json({ status: 'success', data: { url: ResumeService.downloadUrl(file.fileUrl) } });
});
