import { interviewSummary } from './interviewProfile.js';
import pdfParse from 'pdf-parse/lib/pdf-parse.js';
import mammoth from 'mammoth';
import ImageKit from '@imagekit/nodejs';
import path from 'path';
import AIService from './AIService.js';
import Resume from '../models/Resume.js';
import User from '../models/User.js';
import Profile from '../models/Profile.js';
import Skill from '../models/Skill.js';
import Analytics from '../models/Analytics.js';

// ─── ImageKit (required — no local fallback) ──────────────────────────────────
let _ik = null;

function getImageKit() {
  if (_ik) return _ik;

  const { IMAGEKIT_PUBLIC_KEY, IMAGEKIT_PRIVATE_KEY, IMAGEKIT_URL_ENDPOINT } = process.env;

  if (!IMAGEKIT_PUBLIC_KEY || !IMAGEKIT_PRIVATE_KEY || !IMAGEKIT_URL_ENDPOINT
      || IMAGEKIT_PRIVATE_KEY.startsWith('your_')) {
    throw new Error(
      'ImageKit is not configured. Set IMAGEKIT_PUBLIC_KEY, IMAGEKIT_PRIVATE_KEY, and IMAGEKIT_URL_ENDPOINT in .env'
    );
  }

  _ik = new ImageKit({
    publicKey:   IMAGEKIT_PUBLIC_KEY,
    privateKey:  IMAGEKIT_PRIVATE_KEY,
    urlEndpoint: IMAGEKIT_URL_ENDPOINT,
  });
  console.log('[ResumeService] ImageKit initialized.');
  return _ik;
}

// ─── Profile Completion Calculator ────────────────────────────────────────────
export const calculateCompletion = (profile, user) => {
  const checks = [
    { value: user?.name,                       weight: 10 },
    { value: profile?.bio,                     weight: 10 },
    { value: profile?.github,                  weight:  8 },
    { value: profile?.linkedin,                weight:  8 },
    { value: profile?.portfolio,               weight:  5 },
    { value: profile?.currentRole,             weight: 10 },
    { value: profile?.experienceLevel,         weight:  8 },
    { value: profile?.education?.length > 0,   weight: 15 },
    { value: profile?.experience?.length > 0,  weight: 16 },
    { value: profile?.projects?.length > 0,    weight: 10 },
  ];
  const total  = checks.reduce((s, c) => s + c.weight, 0);
  const earned = checks.reduce((s, c) => s + (c.value ? c.weight : 0), 0);
  return Math.round((earned / total) * 100);
};

// ─── ResumeService ────────────────────────────────────────────────────────────
class ResumeService {

  // ── 1. Extract text from buffer ──────────────────────────────────────────
  async extractText(fileBuffer, originalNameOrMime, mimeType = '') {
    const ext = path.extname(typeof originalNameOrMime === 'string' && originalNameOrMime.includes('.') ? originalNameOrMime : '').toLowerCase();
    const actualMime = mimeType || (typeof originalNameOrMime === 'string' && !originalNameOrMime.includes('.') ? originalNameOrMime : '');

    console.log(`📄 [ResumeService:extractText] Start parsing. Ext: "${ext}", Mime: "${actualMime}"`);

    try {
      if (ext === '.pdf' || actualMime === 'application/pdf') {
        console.log('📄 [ResumeService:extractText] Using pdf-parse...');
        const data = await pdfParse(fileBuffer);
        if (!data.text || data.text.trim().length < 30) {
          console.error('❌ [ResumeService:extractText] PDF text content was too short or empty.');
          throw new Error('PDF appears to be image-based or empty. Please use a text-based PDF.');
        }
        console.log(`✅ [ResumeService:extractText] PDF parsed. Length: ${data.text.trim().length} chars`);
        return data.text.trim();
      }

      if (
        ext === '.docx' || ext === '.doc' ||
        actualMime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
        actualMime === 'application/msword'
      ) {
        console.log('📄 [ResumeService:extractText] Using mammoth for DOCX...');
        const result = await mammoth.extractRawText({ buffer: fileBuffer });
        if (!result.value || result.value.trim().length < 30) {
          console.error('❌ [ResumeService:extractText] DOCX text content was too short or empty.');
          throw new Error('DOCX file appears to be empty or unreadable.');
        }
        console.log(`✅ [ResumeService:extractText] DOCX parsed. Length: ${result.value.trim().length} chars`);
        return result.value.trim();
      }

      // Plain-text fallback
      console.log('📄 [ResumeService:extractText] Falling back to plain-text decoder...');
      const text = fileBuffer.toString('utf-8').trim();
      if (text.length < 30) {
        console.error('❌ [ResumeService:extractText] Plain text was too short or empty.');
        throw new Error('File appears to be empty.');
      }
      console.log(`✅ [ResumeService:extractText] Plain text decoded. Length: ${text.length} chars`);
      return text;

    } catch (err) {
      if (err.message.includes('PDF') || err.message.includes('DOCX') || err.message.includes('empty')) {
        throw err;
      }
      console.error('❌ [ResumeService:extractText] Text extraction error:', err.message);
      throw new Error('Failed to extract text. Ensure the file is not password-protected or corrupted.');
    }
  }

  // ── 2. Upload to ImageKit (no local fallback) ─────────────────────────────
  downloadUrl(fileUrl) {
    const urlEndpoint = process.env.IMAGEKIT_URL_ENDPOINT?.replace(/\/$/, '');
    if (!urlEndpoint || !fileUrl.startsWith(urlEndpoint + '/ai-interview-coach/resumes/')) {
      throw new Error('Unknown resume storage path.');
    }
    return getImageKit().helper.buildSrc({
      urlEndpoint, src: fileUrl.slice(urlEndpoint.length), signed: true, expiresIn: 120,
    });
  }

  async uploadToImageKit(file) {
    console.log('☁️ [ResumeService:uploadToImageKit] Initiating ImageKit file upload...');
    const ik       = getImageKit(); // throws if not configured
    const ext      = path.extname(file.originalname || '.pdf');
    const fileName = `resume_${Date.now()}_${Math.random().toString(36).slice(2, 8)}${ext}`;

    try {
      const response = await ik.files.upload({
        file:            file.buffer.toString('base64'),
        fileName,
        folder:          '/ai-interview-coach/resumes',
        useUniqueFileName: true,
        isPrivateFile: true,
        tags:            ['resume'],
      });

      return { fileUrl: response.url, publicId: response.fileId, fileSize: response.size };
    } catch (err) {
      console.error('❌ [ResumeService:uploadToImageKit] ImageKit upload request failed:', err.message);
      throw err;
    }
  }

  // ── 3. Delete from ImageKit ────────────────────────────────────────────────
  async deleteFile(publicId) {
    if (!publicId) return;
    try {
      const ik = getImageKit();
      await ik.files.delete(publicId);
      console.log('[ResumeService] Deleted from ImageKit:', publicId);
    } catch (err) {
      console.error('[ResumeService] ImageKit delete failed:', err.message);
    }
  }

  // ── 4. Phase-1: Upload file + extract text → return resume doc immediately
  //    (AI parsing happens in the background via parseInBackground)
  async uploadAndExtract(userId, file) {
    console.log('🚀 [ResumeService:uploadAndExtract] Starting Phase-1...');
    
    // a) Extract text first (fast, local — PDF/DOCX parsing)
    const extractedText = await this.extractText(file.buffer, file.originalname, file.mimetype);

    // b) Upload file to ImageKit
    const { fileUrl, publicId } = await this.uploadToImageKit(file);

    // c) Create a resume document with parseStatus = 'pending'
    console.log('💾 [ResumeService:uploadAndExtract] Creating Resume document in database...');
    const resume = await Resume.create({
      userId,
      fileUrl,
      publicId,
      extractedText,
      parseStatus: 'pending',
    }).catch(async err => {
      await this.deleteFile(publicId);
      throw err;
    });

    console.log(`✅ [ResumeService:uploadAndExtract] Phase-1 Complete. Resume ID: ${resume._id}. Status: pending.`);
    return resume;
  }

  // ── 5. Phase-2 (background): Run AI parse and update the resume document
  async parseInBackground(resume) {
    const resumeId = resume._id;
    console.log(`\n🧠 [ResumeService:parseInBackground] Starting Phase-2 AI parsing for Resume: ${resumeId}`);
    
    try {
      // Mark as parsing
      await Resume.findByIdAndUpdate(resumeId, { parseStatus: 'parsing' });
      console.log(`🔄 [ResumeService:parseInBackground] Status updated to 'parsing' in database.`);

      // AI call
      let parsedData;
      try {
        console.log('🤖 [ResumeService:parseInBackground] Calling AIService.parseResume...');
        parsedData = await AIService.parseResume(resume.extractedText);
        console.log('✅ [ResumeService:parseInBackground] AIService.parseResume responded successfully.');
      } catch (err) {
        console.error('❌ [ResumeService:parseInBackground] AIService call failed:', err.message);
        await Resume.findByIdAndUpdate(resumeId, {
          parseStatus: 'failed',
          parseError:  err.message,
        });
        return;
      }

      // Normalise
      const skills     = Array.isArray(parsedData.skills)     ? parsedData.skills.filter(Boolean)     : [];
      const experience = Array.isArray(parsedData.experience) ? parsedData.experience                  : [];
      const projects   = Array.isArray(parsedData.projects)   ? parsedData.projects                   : [];
      const education  = Array.isArray(parsedData.education)  ? parsedData.education                  : [];
      const score      = Math.min(100, Math.max(0, Number(parsedData.score) || 60));

      console.log(`📊 [ResumeService:parseInBackground] Normalised data - Score: ${score}, Skills: [${skills.join(', ')}]`);

      // Update resume with parsed data
      console.log('💾 [ResumeService:parseInBackground] Updating Resume document with parsed critique...');
      await Resume.findByIdAndUpdate(resumeId, {
        skills, experience, projects, education, score,
        interviewSummary: interviewSummary({ skills, experience, projects }),
        strengths:   Array.isArray(parsedData.strengths)   ? parsedData.strengths   : [],
        weaknesses:  Array.isArray(parsedData.weaknesses)  ? parsedData.weaknesses  : [],
        suggestions: Array.isArray(parsedData.suggestions) ? parsedData.suggestions : [],
        parseStatus: 'done',
        parseError:  '',
      });
      console.log(`✅ [ResumeService:parseInBackground] Resume document updated successfully.`);

      const userId = resume.userId;

      // Sync to User
      console.log('🔄 [ResumeService:parseInBackground] Syncing skills and role with User document...');
      await User.findByIdAndUpdate(userId, {
        skills,
        experience: experience[0]?.role || '',
        education:  education[0]?.degree || '',
      });

      // Sync to Profile
      console.log('🔄 [ResumeService:parseInBackground] Syncing detailed Profile timelines...');
      let profile = await Profile.findOne({ userId });
      if (!profile) profile = new Profile({ userId });

      if (experience.length > 0) {
        profile.experience  = experience.map(e => ({ role: e.role || '', company: e.company || '', duration: e.duration || '', description: e.description || '' }));
        profile.currentRole = experience[0]?.role || '';
      }
      if (education.length > 0) {
        profile.education = education.map(e => ({ degree: e.degree || '', school: e.school || '', year: e.year || '' }));
      }
      if (projects.length > 0) {
        profile.projects = projects.map(p => ({ title: p.title || '', description: p.description || '', technologies: Array.isArray(p.technologies) ? p.technologies : [] }));
      }

      const user = await User.findById(userId);
      profile.completionPercentage = calculateCompletion(profile, user);
      await profile.save();
      console.log(`✅ [ResumeService:parseInBackground] Profile sync complete (Completion: ${profile.completionPercentage}%).`);

      // Sync Skills
      if (skills.length > 0) {
        console.log(`💪 [ResumeService:parseInBackground] Upserting ${skills.length} skills into Skill collection...`);
        const ops = skills.map(name => ({
          updateOne: {
            filter: { userId, name },
            update: { $set: { userId, name, category: 'Technical', proficiency: 'Intermediate' } },
            upsert: true,
          },
        }));
        await Skill.bulkWrite(ops);

        // Analytics skill tracking
        try {
          console.log('📊 [ResumeService:parseInBackground] Syncing Analytics skills tracking...');
          let analytics = await Analytics.findOne({ userId });
          if (!analytics) {
            analytics = await Analytics.create({ userId, weeklyProgress: [], monthlyProgress: [], skillsTracking: [] });
          }
          skills.forEach(name => {
            if (!analytics.skillsTracking.find(s => s.skill.toLowerCase() === name.toLowerCase())) {
              analytics.skillsTracking.push({ skill: name, level: score, improvement: 0, trend: [score] });
            }
          });
          await analytics.save();
          console.log('✅ [ResumeService:parseInBackground] Analytics synced.');
        } catch (e) {
          console.error('❌ [ResumeService:parseInBackground] Analytics sync failed:', e.message);
        }
      }

      console.log(`🎉 [ResumeService:parseInBackground] Background parse successfully completed for Resume: ${resumeId}\n`);

    } catch (err) {
      console.error(`❌ [ResumeService:parseInBackground] Background parse crashed for ${resumeId}:`, err.message);
      await Resume.findByIdAndUpdate(resumeId, {
        parseStatus: 'failed',
        parseError:  err.message,
      }).catch(() => {});
    }
  }
}

export default new ResumeService();
