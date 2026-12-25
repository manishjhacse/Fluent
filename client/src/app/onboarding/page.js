'use client';

import { useResumeStatus } from '@/services/useResumeStatus';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../context/AuthContext.js';
import Navbar from '../../components/Navbar.js';
import Footer from '../../components/Footer.js';
import api from '../../services/api.js';
import toast from '../../components/Toaster.js';

export default function OnboardingWizard() {
  const { user, isAuthenticated, loading: authLoading, reloadProfile } = useAuth();
  const router = useRouter();

  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [parsingStatus, setParsingStatus] = useState('');
  const [dragActive, setDragActive] = useState(false);

  useEffect(() => {
    if (!authLoading) {
      if (!isAuthenticated) {
        router.push('/login');
      } else if (user?.onboardingCompleted) {
        router.push('/dashboard');
      }
    }
  }, [isAuthenticated, authLoading, user, router]);

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      const ext = droppedFile.name.split('.').pop().toLowerCase();
      if (ext === 'pdf' || ext === 'docx') {
        setFile(droppedFile);
      } else {
        toast.error('Invalid file format', 'Only PDF and DOCX files are allowed.');
      }
    }
  };

  const [resumeId, setResumeId] = useState(null);
  useResumeStatus(resumeId, async resume => {
    if (resume.parseStatus === 'failed') {
      setResumeId(null);
      setLoading(false);
      toast.error('Analysis failed', 'Try another file or skip this step.');
      return;
    }
    await api.patch('/auth/profile', { onboardingCompleted: true });
    await reloadProfile();
    toast.success('Onboarding complete!', 'Your profile is ready.');
    router.push('/dashboard');
  }, () => {
    setResumeId(null);
    setLoading(false);
    toast.error('Could not finish setup', 'Please try again or skip this step.');
  });

  const handleUploadAndComplete = async () => {
    if (!file) {
      return toast.error('No file selected', 'Please select a PDF or DOCX file.');
    }

    setLoading(true);
    setParsingStatus('Uploading resume to secure vault...');

    const formData = new FormData();
    formData.append('resume', file);

    try {
      const res = await api.post('/resumes/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      const resume = res.data?.data?.resume;
      if (resume) {
        setParsingStatus('Analyzing your resume...');
        setResumeId(resume._id);
      } else {
        throw new Error('No resume metadata returned.');
      }
    } catch (error) {
      console.error('Resume upload failed:', error);
      toast.error('Upload failed', error.response?.data?.message || 'Try another file or skip this step.');
      setLoading(false);
    }
  };

  const handleSkip = async () => {
    setLoading(true);
    setParsingStatus('Configuring baseline developer profile...');
    try {
      await api.patch('/auth/profile', {
        onboardingCompleted: true,
      });
      await reloadProfile();
      toast.success('Welcome to Fluent', 'You can upload a resume anytime from your dashboard.');
      router.push('/dashboard');
    } catch (error) {
      toast.error('Failed to skip onboarding');
      setLoading(false);
    }
  };

  if (authLoading || (isAuthenticated && user?.onboardingCompleted)) {
    return (
      <div className="bg-linen min-h-screen flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <div className="w-5 h-5 border-2 border-bone border-t-cobalt rounded-full animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div className="bg-linen min-h-screen flex flex-col">
      <Navbar />

      <main className="flex-1 flex items-center justify-center pt-24 pb-16 px-6">
        <div className="setup-panel bg-white border border-bone rounded-3xl max-w-[520px] w-full p-10 text-center shadow-xl">
          {loading ? (
            <div className="py-8 flex flex-col items-center gap-6">
              <div className="w-9 h-9 border-2 border-bone border-t-cobalt rounded-full animate-spin" />
              <div>
                <h2 className="font-display text-2xl font-normal text-navy mb-2">
                  Calibrating Your Profile
                </h2>
                <p className="text-[12px] text-steel leading-relaxed">
                  {parsingStatus}
                </p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-8">
              <div>
                <p className="text-[12px] font-semibold text-cobalt tracking-[0.08em] uppercase mb-2">
                  Step 1 of 1
                </p>
                <h2 className="font-display text-[40px] font-normal text-navy tracking-[-0.02em] leading-[1.1] mb-3">
                  Set up your profile.
                </h2>
                <p className="text-[12px] text-steel leading-[1.7] max-w-[420px] mx-auto">
                  You have 5 starting credits. Parsing a resume costs 1 credit and helps tailor questions to your skills and projects.
                </p>
              </div>

              {/* Drag and Drop Zone */}
              <div
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                onClick={() => document.getElementById('resume-file-input').click()}
                className={`border-2 border-dashed rounded-3xl px-6 py-10 cursor-pointer transition-all flex flex-col items-center gap-3 ${
                  dragActive
                    ? 'border-cobalt bg-cobalt-light'
                    : 'border-bone-dark bg-surface-3 hover:border-cobalt/60'
                }`}
              >
                <input
                  id="resume-file-input"
                  type="file"
                  accept=".pdf,.docx"
                  onChange={handleFileChange}
                  className="hidden"
                />

                <div className="w-11 h-11 rounded-full bg-white flex items-center justify-center text-cobalt border border-bone">
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                    <path d="M10 3V13M10 3L6 7M10 3L14 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M3 14V16C3 16.55 3.45 17 4 17H16C16.55 17 17 16.55 17 16V14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                  </svg>
                </div>

                <div>
                  <p className="text-[14px] font-semibold text-navy">
                    {file ? file.name : 'Click to browse or drag & drop'}
                  </p>
                  <p className="text-[12px] text-steel mt-1">
                    Supports PDF and DOCX up to 5MB
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-3">
                <button
                  type="button"
                  onClick={handleUploadAndComplete}
                  disabled={!file}
                  className="w-full inline-flex items-center justify-center gap-2 px-7 py-3.5 text-[15px] font-semibold rounded-2xl bg-cobalt text-white border border-cobalt cursor-pointer transition-all hover:bg-cobalt-hover disabled:opacity-45 disabled:pointer-events-none"
                >
                  Analyze & Complete Setup →
                </button>

                <button
                  type="button"
                  onClick={handleSkip}
                  className="bg-transparent border-none text-[12px] font-semibold text-steel cursor-pointer p-2 transition-colors hover:text-navy"
                >
                  Skip for now →
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
