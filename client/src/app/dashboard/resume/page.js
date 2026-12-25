'use client';

import { useResumeStatus } from '@/services/useResumeStatus';

import { scheduleLoad } from '@/services/scheduleLoad';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../../context/AuthContext.js';
import CommandRail from '../../../components/CommandRail.js';
import api from '../../../services/api.js';
import toast from '../../../components/Toaster.js';

export default function ResumeCritique() {
  const { isAuthenticated, loading: authLoading, reloadProfile } = useAuth();
  const router = useRouter();

  const [file, setFile] = useState(null);
  const [resumes, setResumes] = useState([]);
  const [selectedResume, setSelectedResume] = useState(null);
  const [loading, setLoading] = useState(false);
  const [listLoading, setListLoading] = useState(true);
  const [showRawText, setShowRawText] = useState(false);
  const [activeTab, setActiveTab] = useState('upload');
  const [parsingResumeId, setParsingResumeId] = useState(null);

  const fetchResumes = React.useCallback(async () => {
    setListLoading(true);
    try {
      const res = await api.get('/resumes');
      if (res.data?.data?.resumes) {
        const list = res.data.data.resumes;
        setResumes(list);
        setSelectedResume(prev => list.find(item => item._id === prev?._id) || list[0] || null);
        const pending = list.find(item => ['pending', 'parsing'].includes(item.parseStatus));
        setParsingResumeId(pending?._id || null);
      }
    } catch (error) {
      console.error('Failed to fetch resumes.', error);
    } finally {
      setListLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
    } else if (isAuthenticated) {
      return scheduleLoad(fetchResumes);
    }
  }, [isAuthenticated, authLoading, router, fetchResumes]);

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  useResumeStatus(parsingResumeId, async resume => {
    setParsingResumeId(null);
    if (resume.parseStatus === 'done') {
      toast.success('Resume analysis complete', 'Scorecard generated below.');
      await reloadProfile();
    } else {
      await reloadProfile();
      toast.error('AI analysis failed', 'Please try uploading again.');
    }
    await fetchResumes();
  }, () => {
    setParsingResumeId(null);
    toast.error('Could not check resume progress', 'Refresh to try again.');
  });

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      return toast.error('No file selected', 'Please select a PDF or DOCX file.');
    }

    setLoading(true);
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
        setFile(null);
        void reloadProfile();
        toast.success('Resume uploaded', 'AI is processing your document...');
        setSelectedResume(resume);
        setParsingResumeId(resume._id);
        await fetchResumes();
        setActiveTab('history');
      }
    } catch (error) {
      toast.error('Upload failed', error.response?.data?.message || 'Check connection or file format.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (resumeId) => {
    if (!confirm('Are you sure you want to delete this resume? This cannot be undone.')) {
      return;
    }

    try {
      await api.delete(`/resumes/${resumeId}`);
      toast.success('Resume removed');

      if (selectedResume?._id === resumeId) {
        setSelectedResume(null);
      }

      await fetchResumes();
      await reloadProfile();
    } catch {
      toast.error('Failed to delete resume');
    }
  };

  if (authLoading) {
    return (
      <div className="workspace">
        <CommandRail />
        <div className="workspace-body">
          <div className="skeleton-shimmer h-[200px] rounded-3xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="workspace">
      <CommandRail />

      <div className="workspace-body page-enter">
        {/* Header */}
        <div className="mb-10">
          <p className="text-[12px] font-semibold text-steel tracking-[0.06em] uppercase mb-1.5">
            Career profile
          </p>
          <h1 className="font-display text-[40px] font-normal text-navy tracking-[-0.02em] leading-[1.1]">
            Resume review
          </h1>
          <p className="text-[14px] text-steel mt-2">
            Check your resume for skill gaps and use it to personalize your interviews.
          </p>
        </div>

        {/* Tab switcher */}
        <div className="flex gap-6 border-b border-bone mb-8">
          <button
            type="button"
            onClick={() => setActiveTab('upload')}
            className={`py-3 text-[12px] font-bold tracking-[0.06em] uppercase bg-transparent border-none border-b-2 cursor-pointer transition-all ${
              activeTab === 'upload' ? 'border-b-cobalt text-cobalt' : 'border-b-transparent text-steel hover:text-navy'
            }`}
          >
            Upload Resume
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`py-3 text-[12px] font-bold tracking-[0.06em] uppercase bg-transparent border-none border-b-2 cursor-pointer transition-all ${
              activeTab === 'history' ? 'border-b-cobalt text-cobalt' : 'border-b-transparent text-steel hover:text-navy'
            }`}
          >
            History ({resumes.length})
          </button>
        </div>

        {/* 2 Column layout */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(300px,36%)_minmax(0,1fr)] gap-8 items-start">
          {/* Left panel */}
          <div>
            {activeTab === 'upload' ? (
              <div className="bg-white border border-bone rounded-3xl p-6 shadow-sm">
                <div className="flex justify-between items-center mb-5">
                  <h3 className="text-[12px] font-bold text-steel tracking-[0.06em] uppercase">
                    Upload Document
                  </h3>
                  <span className="inline-flex items-center px-2.5 py-0.5 text-[12px] font-semibold rounded-full bg-cobalt-light text-cobalt border border-cobalt-pale">
                    1 credit
                  </span>
                </div>

                <form onSubmit={handleUpload} className="flex flex-col gap-5">
                  <div className="border-2 border-dashed border-bone-dark rounded-2xl px-6 py-10 text-center bg-surface-3 relative transition-all hover:border-cobalt/60">
                    <input
                      type="file"
                      accept=".pdf,.docx"
                      onChange={handleFileChange}
                      className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                    />
                    <div className="flex flex-col items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-cobalt border border-bone">
                        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                          <path d="M10 3V13M10 3L6 7M10 3L14 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                          <path d="M3 14V16C3 16.55 3.45 17 4 17H16C16.55 17 17 16.55 17 16V14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                        </svg>
                      </div>
                      <div>
                        <p className="text-[14px] font-semibold text-navy">
                          {file ? file.name : 'Click or drop PDF / DOCX'}
                        </p>
                        <p className="text-[12px] text-steel mt-1">
                          Maximum file size 5MB
                        </p>
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading || !file}
                    className="w-full inline-flex items-center justify-center gap-2 px-7 py-3.5 text-[15px] font-semibold rounded-2xl bg-cobalt text-white border border-cobalt cursor-pointer transition-all hover:bg-cobalt-hover disabled:opacity-45 disabled:pointer-events-none"
                  >
                    {loading ? (
                      <><span className="inline-block w-3.5 h-3.5 border-2 border-white/25 border-t-white rounded-full animate-spin" /> Parsing Document...</>
                    ) : (
                      <>Analyze Resume →</>
                    )}
                  </button>
                </form>
              </div>
            ) : (
              <div className="bg-white border border-bone rounded-3xl p-6 shadow-sm">
                <h3 className="text-[12px] font-bold text-steel tracking-[0.06em] uppercase mb-5">
                  Uploaded Resumes
                </h3>

                {listLoading ? (
                  <div className="py-8 text-center">
                    <div className="w-5 h-5 border-2 border-bone border-t-cobalt rounded-full animate-spin mx-auto" />
                  </div>
                ) : resumes.length === 0 ? (
                  <p className="text-[12px] text-steel italic">No resumes uploaded yet.</p>
                ) : (
                  <div className="flex flex-col gap-3 max-h-[480px] overflow-y-auto">
                    {resumes.map((res) => {
                      const fileName = res.fileUrl ? res.fileUrl.split('/').pop() : 'Resume';
                      const isSelected = selectedResume?._id === res._id;
                      const isParsing = res.parseStatus === 'pending' || res.parseStatus === 'parsing';
                      const isFailed = res.parseStatus === 'failed';

                      return (
                        <div
                          key={res._id}
                          className={`p-4 rounded-xl border flex flex-col gap-3 transition-all ${
                            isSelected ? 'border-cobalt bg-cobalt-light' : 'border-bone bg-white'
                          }`}
                        >
                          <div className="flex justify-between items-start gap-2">
                            <div className="min-w-0">
                              <p className="text-[12px] font-bold text-navy overflow-hidden text-ellipsis whitespace-nowrap" title={fileName}>
                                {fileName}
                              </p>
                              <p className="text-[11px] text-steel mt-0.5">
                                {new Date(res.createdAt).toLocaleDateString()}
                              </p>
                            </div>
                            {isParsing ? (
                              <span className="inline-flex items-center px-2 py-0.5 text-[11px] font-semibold rounded-full bg-warning-light text-warning border border-warning-pale">
                                Parsing…
                              </span>
                            ) : isFailed ? (
                              <span className="inline-flex items-center px-2 py-0.5 text-[11px] font-semibold rounded-full bg-error-light text-error border border-error-pale">
                                Failed
                              </span>
                            ) : (
                              <span className="font-mono text-[14px] font-semibold text-cobalt">
                                {res.score}%
                              </span>
                            )}
                          </div>

                          <div className="flex gap-2 justify-end">
                            {!isParsing && (
                              <button
                                type="button"
                                onClick={() => setSelectedResume(res)}
                                className="px-2.5 py-1 text-[12px] font-semibold border border-bone-dark rounded-lg bg-white cursor-pointer text-navy hover:bg-alabaster"
                              >
                                View
                              </button>
                            )}
                            <button type="button" onClick={async () => {
                              try {
                                const { data } = await api.get(`/resumes/${res._id}/download`);
                                window.location.assign(data.data.url);
                              } catch { toast.error('Could not open your resume.'); }
                            }} className="px-2.5 py-1 text-[12px] font-semibold border border-bone-dark rounded-lg bg-white cursor-pointer text-steel hover:text-navy">
                              Download
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(res._id)}
                              className="px-2.5 py-1 text-[12px] font-semibold border border-error-pale rounded-lg bg-error-light cursor-pointer text-error hover:bg-error-pale"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right panel: Details & Analysis */}
          <div>
            {selectedResume ? (
              <div className="flex flex-col gap-6">
                {/* Score overview card */}
                <div className="bg-white border border-bone rounded-3xl p-6 shadow-sm">
                  <div className="flex items-center justify-between gap-6 mb-6 pb-6 border-b border-bone">
                    <div>
                      <p className="text-[12px] font-bold text-cobalt tracking-[0.06em] uppercase mb-1">
                        AI Audit Summary
                      </p>
                      <h2 className="text-xl font-semibold leading-tight text-navy">Resume Strength Index</h2>
                      <p className="text-[12px] text-steel mt-1">
                        Evaluated: {new Date(selectedResume.createdAt).toLocaleString()}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="font-display text-[56px] font-normal text-cobalt leading-none">
                        {selectedResume.score}%
                      </p>
                      <p className="text-[12px] text-steel font-medium mt-1">
                        Quality rating
                      </p>
                    </div>
                  </div>

                  {/* Strengths & Growth Areas */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                    <div className="bg-success-light border border-success-pale rounded-2xl p-5">
                      <h4 className="text-[12px] font-bold text-success tracking-[0.06em] uppercase mb-3 flex items-center gap-1.5">
                        ✓ Core Strengths
                      </h4>
                      <ul className="flex flex-col gap-2 pl-5 m-0 list-disc">
                        {selectedResume.strengths?.map((str, idx) => (
                          <li key={idx} className="text-[12px] text-navy-60 leading-relaxed">{str}</li>
                        )) || <li className="text-[12px] text-steel">No strengths logged.</li>}
                      </ul>
                    </div>

                    <div className="bg-error-light border border-error-pale rounded-2xl p-5">
                      <h4 className="text-[12px] font-bold text-error tracking-[0.06em] uppercase mb-3 flex items-center gap-1.5">
                        ⚠ Areas for Growth
                      </h4>
                      <ul className="flex flex-col gap-2 pl-5 m-0 list-disc">
                        {selectedResume.weaknesses?.map((weak, idx) => (
                          <li key={idx} className="text-[12px] text-navy-60 leading-relaxed">{weak}</li>
                        )) || <li className="text-[12px] text-steel">No weaknesses logged.</li>}
                      </ul>
                    </div>
                  </div>

                  {/* Refinement blueprints */}
                  <div className="bg-surface-3 border border-bone rounded-2xl p-5 mb-6">
                    <h4 className="text-[12px] font-bold text-navy tracking-[0.06em] uppercase mb-3">
                      AI Recommendations
                    </h4>
                    <ol className="flex flex-col gap-2 pl-5 m-0 list-decimal">
                      {selectedResume.suggestions?.map((sug, idx) => (
                        <li key={idx} className="text-[12px] text-navy-60 leading-relaxed">{sug}</li>
                      )) || <li className="text-[12px] text-steel">No suggestions provided.</li>}
                    </ol>
                  </div>

                  {/* Extracted metadata */}
                  <div className="flex flex-col gap-5 pt-6 border-t border-bone">
                    {/* Skills */}
                    <div>
                      <p className="text-[12px] font-bold text-steel tracking-[0.06em] uppercase mb-3">
                        Identified Tech Core
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {selectedResume.skills?.map((skill, idx) => (
                          <span key={idx} className="inline-flex items-center px-2.5 py-0.5 text-[12px] font-semibold rounded-full bg-surface-3 text-steel border border-bone-dark">
                            {skill}
                          </span>
                        )) || <span className="text-[12px] text-steel">None parsed.</span>}
                      </div>
                    </div>

                    {/* Education */}
                    {selectedResume.education?.length > 0 && (
                      <div>
                        <p className="text-[12px] font-bold text-steel tracking-[0.06em] uppercase mb-3">
                          Credentials Timeline
                        </p>
                        <div className="flex flex-col gap-3">
                          {selectedResume.education.map((edu, idx) => (
                            <div key={idx} className="border-l-2 border-cobalt pl-3">
                              <p className="text-[14px] font-semibold text-navy">{edu.degree}</p>
                              <p className="text-[12px] text-steel">{edu.school} · {edu.year}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Experience */}
                    {selectedResume.experience?.length > 0 && (
                      <div>
                        <p className="text-[12px] font-bold text-steel tracking-[0.06em] uppercase mb-3">
                          Professional History
                        </p>
                        <div className="flex flex-col gap-4">
                          {selectedResume.experience.map((exp, idx) => (
                            <div key={idx} className="border-l-2 border-success pl-3">
                              <p className="text-[14px] font-semibold text-navy">{exp.role}</p>
                              <p className="text-[12px] text-steel mb-1">{exp.company} · {exp.duration}</p>
                              <p className="text-[12px] text-navy-60 leading-relaxed">{exp.description}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Projects */}
                    {selectedResume.projects?.length > 0 && (
                      <div>
                        <p className="text-[12px] font-bold text-steel tracking-[0.06em] uppercase mb-3">
                          Projects Catalog
                        </p>
                        <div className="flex flex-col gap-4">
                          {selectedResume.projects.map((proj, idx) => (
                            <div key={idx} className="border-l-2 border-warning pl-3">
                              <p className="text-[14px] font-semibold text-navy">{proj.title}</p>
                              {proj.technologies?.length > 0 && (
                                <div className="flex flex-wrap gap-1.5 my-1">
                                  {proj.technologies.map((tech, tIdx) => (
                                    <span key={tIdx} className="inline-flex items-center px-2 py-0.5 text-[11px] font-semibold rounded-full bg-surface-3 text-steel border border-bone-dark">
                                      {tech}
                                    </span>
                                  ))}
                                </div>
                              )}
                              <p className="text-[12px] text-navy-60 leading-relaxed">{proj.description}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Raw text collapsible */}
                  <div className="pt-5 mt-5 border-t border-bone">
                    <button
                      type="button"
                      onClick={() => setShowRawText(!showRawText)}
                      className="text-[12px] font-semibold text-cobalt bg-transparent border-none cursor-pointer p-0 hover:underline"
                    >
                      {showRawText ? '▲ Hide raw text' : '▼ View raw extracted text'}
                    </button>
                    {showRawText && (
                      <div className="mt-3 p-4 bg-surface-3 rounded-xl text-[12px] font-mono text-navy-60 max-h-[200px] overflow-y-auto whitespace-pre-wrap leading-relaxed">
                        {selectedResume.extractedText || 'No text extracted.'}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white border border-bone rounded-3xl shadow-sm text-center py-16 px-8">
                <p className="text-[14px] font-semibold text-navy mb-1.5">
                  No resume selected
                </p>
                <p className="text-[12px] text-steel">
                  Select a resume from history or upload a new PDF/DOCX to view AI audit results.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
