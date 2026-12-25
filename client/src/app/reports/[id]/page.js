'use client';

import { scheduleLoad } from '@/services/scheduleLoad';

import React, { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAuth } from '../../../context/AuthContext.js';
import CommandRail from '../../../components/CommandRail.js';
import CertificateActions from './CertificateActions';
import { publicReportUrl } from './certificate';
import api from '../../../services/api.js';
import toast from '../../../components/Toaster.js';
import {
  ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, Radar,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
} from 'recharts';

/* ─── Score ring ─────────────────────────────────────────────────────────── */

function ScoreRing({ score, size = 140 }) {
  const strokeW = 8;
  const r = (size - strokeW) / 2;
  const c = size / 2;
  const circ = 2 * Math.PI * r;
  const dash = (score / 100) * circ;
  const color = score >= 80 ? 'var(--success)' : score >= 60 ? 'var(--warning)' : 'var(--error)';
  const textClass = score >= 80 ? 'text-success' : score >= 60 ? 'text-warning' : 'text-error';

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={c} cy={c} r={r} fill="none" stroke="var(--bone)" strokeWidth={strokeW} />
        <circle
          cx={c}
          cy={c}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={strokeW}
          strokeDasharray={`${dash} ${circ - dash}`}
          strokeLinecap="round"
          className="transition-[stroke-dasharray] duration-1000 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-0.5">
        <p className={`font-display text-[32px] font-normal leading-none tracking-[-0.02em] ${textClass}`}>{score}</p>
        <p className="font-mono text-[11px] text-steel tracking-[0.04em]">/100</p>
      </div>
    </div>
  );
}

/* ─── Skill bar ──────────────────────────────────────────────────────────── */

function SkillBar({ name, score }) {
  const textClass = score >= 80 ? 'text-success' : score >= 60 ? 'text-warning' : 'text-error';
  const bgClass = score >= 80 ? 'bg-success' : score >= 60 ? 'bg-warning' : 'bg-error';
  return (
    <div>
      <div className="flex justify-between mb-1.5 items-baseline">
        <p className="text-[14px] font-medium text-navy">{name}</p>
        <span className={`font-mono text-[12px] font-bold ${textClass}`}>{score}</span>
      </div>
      <div className="h-1 bg-bone rounded-xs overflow-hidden">
        <div
          className={`h-full rounded-xs transition-[width] duration-700 ease-out ${bgClass}`}
          style={{ width: `${score}%` }}
        />
      </div>
    </div>
  );
}

/* ─── Answer card ────────────────────────────────────────────────────────── */

function AnswerCard({ answer, idx }) {
  const [open, setOpen] = useState(false);
  const score = answer.score ?? answer.evaluation?.score ?? null;
  const questionText = answer.question || answer.questionId?.text || 'Question';
  const idealAnswer = answer.idealAnswer || answer.evaluation?.suggestedAnswer || answer.evaluation?.suggestedCode || '';
  const suggestedCode = answer.evaluation?.suggestedCode || '';
  const aiEvaluation = answer.aiEvaluation || answer.evaluation?.feedback || '';
  const scoreColor = score >= 80 ? 'var(--success)' : score >= 60 ? 'var(--warning)' : 'var(--error)';
  const scoreText = score >= 80 ? 'text-success' : score >= 60 ? 'text-warning' : 'text-error';

  return (
    <div className="bg-white border border-bone rounded-3xl shadow-sm p-0 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex items-start gap-4 w-full p-5 bg-transparent border-none cursor-pointer text-left"
      >
        {/* Q number + score */}
        <div className="shrink-0 flex flex-col items-center gap-1">
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center border"
            style={{ backgroundColor: `color-mix(in srgb, ${scoreColor} 8%, transparent)`, borderColor: scoreColor }}
          >
            <span className={`font-mono text-[11px] font-bold ${scoreText}`}>
              {score ?? '\u2014'}
            </span>
          </div>
          <p className="font-mono text-[11px] text-steel-light tracking-[0.06em]">Q{idx + 1}</p>
        </div>

        <p className="flex-1 text-[14px] font-medium text-navy leading-[1.55]">
          {questionText}
        </p>

        <svg
          width="14"
          height="14"
          viewBox="0 0 14 14"
          fill="none"
          className={`text-steel-light shrink-0 mt-1 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        >
          <path d="M2.5 4.5L7 9.5L11.5 4.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </button>

      {open && (
        <div className="border-t border-bone p-5 animate-[fade-down_0.2s_cubic-bezier(0.16,1,0.3,1)]">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(answer.userAnswer || answer.codeSubmitted) && (
              <div>
                <p className="text-[12px] font-bold text-steel tracking-[0.06em] uppercase mb-2.5">Your answer</p>
                <div
                  className={`bg-surface-3 rounded-xl p-4 text-[12px] text-navy-60 leading-[1.7] max-h-[200px] overflow-y-auto whitespace-pre-wrap ${
                    answer.codeSubmitted ? 'font-mono' : 'font-body'
                  }`}
                >
                  {answer.userAnswer || answer.codeSubmitted}
                </div>
              </div>
            )}
            {idealAnswer && (
              <div>
                <p className="text-[12px] font-bold text-steel tracking-[0.06em] uppercase mb-2.5">Ideal answer</p>
                <div className="bg-success-light border border-success-pale rounded-xl p-4 text-[12px] text-navy-60 leading-[1.7] max-h-[200px] overflow-y-auto whitespace-pre-wrap">
                  {idealAnswer}
                </div>
              </div>
            )}
          </div>

          {suggestedCode && idealAnswer !== suggestedCode && (
            <div className="mt-4">
              <p className="text-[12px] font-bold text-steel tracking-[0.06em] uppercase mb-2">Reference code</p>
              <pre className="bg-navy text-white rounded-xl p-4 text-[12px] font-mono overflow-x-auto leading-relaxed">
                {suggestedCode}
              </pre>
            </div>
          )}

          {aiEvaluation && (
            <div className="mt-4 pt-4 border-t border-bone">
              <p className="text-[12px] font-bold text-cobalt tracking-[0.06em] uppercase mb-2">AI Evaluation</p>
              <p className="text-[14px] text-navy-60 leading-[1.7]">{aiEvaluation}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ─── Report Scorecard ───────────────────────────────────────────────────── */

export default function ReportScorecard() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const router = useRouter();
  const params = useParams();
  const interviewId = params.id;

  const [report, setReport] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');



  const fetchReport = React.useCallback(async () => {
    try {
      const res = await api.get(`/interviews/${interviewId}/report`);
      if (res.data?.data) {
        setReport(res.data.data.report);
        setAnswers(res.data.data.answers || []);
      }
    } catch (error) {
      if (error.response?.status === 409) {
        toast.info('Finish your interview to view the report.');
        router.replace(`/interview/${interviewId}`);
        return;
      }
      toast.error('Failed to load report'); router.push('/dashboard');
    } finally { setLoading(false); }
  }, [interviewId, router]);

  useEffect(() => {
    if (!authLoading) {
      if (!isAuthenticated) router.push('/login');
      else return scheduleLoad(fetchReport);
    }
  }, [isAuthenticated, authLoading, interviewId, router, fetchReport]);

  const handleCopyShareLink = async () => {
    if (!report?.shareToken) { toast.error('Share token unavailable'); return; }
    const link = publicReportUrl(report.shareToken);
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      window.prompt('Copy your public scorecard link', link);
      return;
    }
    toast.success('Link copied', 'The link shows your name, scores and AI analysis. Your transcript stays private.');
  };

  if (authLoading || loading) {
    return (
      <div className="workspace">
        <CommandRail />
        <div className="workspace-body">
          <div className="flex flex-col gap-4">
            <div className="skeleton-shimmer h-[200px] rounded-3xl" />
            <div className="skeleton-shimmer h-[300px] rounded-3xl" />
          </div>
        </div>
      </div>
    );
  }

  if (!report) return null;

  if (report.status === 'stopped') {
    const { answeredQuestions, totalQuestions, overallScore, gradedQuestions } = report;
    return (
      <div className="workspace">
        <CommandRail />
        <main className="workspace-body">
          <button className="text-cobalt mb-5" onClick={() => router.push('/reports')}>Back to reports</button>
          <section className="bg-white border border-bone rounded-3xl shadow-sm p-6 sm:p-9 mb-6">
            <p className="text-steel mb-3">{report.role} &middot; {report.stopReason === 'expired' ? 'Time expired' : 'Ended early'}</p>
            <h1 className="text-2xl font-semibold text-navy">Interview stopped after {answeredQuestions} of {totalQuestions} questions answered</h1>
            <div className="mt-5 text-3xl font-semibold text-cobalt">
              {overallScore == null ? 'No score' : <>{overallScore}<span className="text-lg text-steel"> / 100</span></>}
            </div>
            <p className="mt-2 text-steel">{gradedQuestions
              ? <>Average of {gradedQuestions} graded {gradedQuestions === 1 ? 'answer' : 'answers'}. Skipped and unanswered questions are excluded.</>
              : answeredQuestions ? 'No grades are available for your submitted answers.' : 'No answers were submitted.'}</p>
            <p className="border-t border-bone pt-4 mt-5 text-sm text-steel">This private result is excluded from completed interview statistics. Session credits have been used.</p>
          </section>
          {answers.map((answer, i) => <AnswerCard key={answer._id} answer={answer} idx={i} />)}
        </main>
      </div>
    );
  }

  const {
    overallScore = 0,
    grade = 'N/A',
    totalQuestions = 0,
    answeredQuestions = 0,
    performanceLevel = 'Developing',
    hireability = 'Not Recommended',
    skills = [],
    strengths: rawStrengths,
    strongAreas = [],
    improvements: rawImprovements,
    improvementSuggestions = [],
    weakAreas = [],
    summary: rawSummary,
    aiSummary = '',
    answerQuality = '',
    recommendedResources = [],
    behaviorInsights = null,
    shareToken = null,
  } = report;

  const strengths = rawStrengths?.length ? rawStrengths : strongAreas;
  const improvements = rawImprovements?.length
    ? rawImprovements
    : (improvementSuggestions?.length ? improvementSuggestions : weakAreas);
  const summary = rawSummary || aiSummary || answerQuality || '';

  const radarData = skills.map((s) => ({ subject: s.name, score: s.score, fullMark: 100 }));
  const barData = answers.slice(0, 8).map((a, i) => ({ name: `Q${i + 1}`, score: a.score ?? null }));

  const isStrongHire = hireability.toLowerCase().includes('strong');
  const isMidHire = hireability.toLowerCase().includes('recommend');
  const hireTextClass = isStrongHire ? 'text-success' : isMidHire ? 'text-warning' : 'text-error';
  const hireBoxClass = isStrongHire
    ? 'bg-success-light/60 border-success-pale'
    : isMidHire
      ? 'bg-warning-light/60 border-warning-pale'
      : 'bg-error-light/60 border-error-pale';

  const TABS = ['overview', 'transcript', 'skill analysis', 'insights'];

  const tooltipStyle = {
    contentStyle: { background: 'var(--white)', border: '1px solid var(--bone)', borderRadius: '12px', color: 'var(--navy)', fontFamily: 'var(--font-body)', fontSize: '0.78rem', boxShadow: '0 4px 12px rgba(15,25,35,0.08)' },
  };

  return (
    <div className="workspace">
      <CommandRail />

      <div className="workspace-body page-enter">

        {/* ── Header ──────────────────────────────────────────────────── */}
        <div className="mb-8">
          <button
            onClick={() => router.push('/dashboard')}
            className="inline-flex items-center gap-1.5 text-[12px] text-steel bg-transparent border-none cursor-pointer mb-6 font-medium p-0 transition-colors hover:text-navy no-print"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M9 2L4 7L9 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
            Back to dashboard
          </button>

          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <div className="flex gap-2 mb-3">
                <span className="inline-flex items-center px-2.5 py-0.5 text-[12px] font-semibold rounded-full bg-cobalt-light text-cobalt border border-cobalt-pale">
                  {report.type || 'Conceptual'}
                </span>
                {report.difficulty && (
                <span className="inline-flex items-center px-2.5 py-0.5 text-[12px] font-semibold rounded-full bg-surface-3 text-steel border border-bone-dark capitalize">
                  {report.difficulty}
                </span>
                )}
              </div>
              <h1 className="font-display text-[40px] font-normal text-navy tracking-[-0.02em] leading-[1.1]">
                {report.role} — Scorecard
              </h1>
              <p className="text-[12px] text-steel mt-2">
                {report.createdAt ? new Date(report.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : ''}
                {report.experienceLevel && ` · ${report.experienceLevel}`}
              </p>
            </div>

            <div className="flex gap-2.5 flex-wrap no-print">
              <CertificateActions key={report._id} report={report} />
              {shareToken && (
                <button
                  onClick={handleCopyShareLink}
                  id="report-share-btn"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[12px] font-semibold rounded-lg bg-white text-navy border border-bone-dark cursor-pointer hover:bg-alabaster"
                >
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M8 2H12V6M12 2L6 8M5.5 4H3C2.45 4 2 4.45 2 5V11C2 11.55 2.45 12 3 12H9C9.55 12 10 11.55 10 11V8.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  Copy public link
                </button>
              )}
              <button
                onClick={() => router.push('/dashboard/interview-setup')}
                id="report-practice-again"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[12px] font-semibold rounded-lg bg-cobalt text-white border border-cobalt cursor-pointer hover:bg-cobalt-hover"
              >
                Practice again →
              </button>
            </div>
          </div>
        </div>

        {/* ── Hero scorecard ──────────────────────────────────────────── */}
        <div className="bg-white border border-bone rounded-3xl p-6 shadow-sm stagger-1 mb-6">
          <div className="score-summary grid grid-cols-1 md:grid-cols-[auto_1fr_auto] gap-8 items-center">
            <ScoreRing score={overallScore} size={140} />

            <div>
              <p className="font-display text-[30px] font-normal text-navy tracking-[-0.015em] leading-[1.15] mb-2.5">
                {performanceLevel}
              </p>
              <p className="text-[14px] text-steel leading-[1.75] max-w-[480px]">
                {summary || 'A detailed AI analysis of your interview performance.'}
              </p>
              <div className="flex gap-2 mt-5">
                <span className="inline-flex items-center px-2.5 py-0.5 text-[12px] font-semibold rounded-full bg-surface-3 text-steel border border-bone-dark font-mono">
                  Grade {grade}
                </span>
                <span className="inline-flex items-center px-2.5 py-0.5 text-[12px] font-semibold rounded-full bg-surface-3 text-steel border border-bone-dark font-mono">
                  {answeredQuestions}/{totalQuestions} answered
                </span>
              </div>
            </div>

            {/* Hiring signal */}
            <div className={`text-center px-6 py-5 rounded-3xl border ${hireBoxClass}`}>
              <p className={`text-[12px] font-bold tracking-[0.08em] uppercase mb-2 opacity-80 ${hireTextClass}`}>
                Hiring signal
              </p>
              <p className={`font-display text-[20px] font-normal leading-tight ${hireTextClass}`}>
                {hireability}
              </p>
            </div>
          </div>

          {/* Skill strip */}
          {skills.length > 0 && (
            <div
              className="grid gap-4 mt-6 pt-6 border-t border-bone"
              style={{ gridTemplateColumns: `repeat(${Math.min(skills.length, 5)}, minmax(0, 1fr))` }}
            >
              {skills.slice(0, 5).map((s) => {
                const textClass = s.score >= 80 ? 'text-success' : s.score >= 60 ? 'text-warning' : 'text-error';
                const bgClass = s.score >= 80 ? 'bg-success' : s.score >= 60 ? 'bg-warning' : 'bg-error';
                return (
                  <div key={s.name} className="text-center">
                    <p className={`font-display text-[24px] font-normal leading-none ${textClass}`}>{s.score}</p>
                    <p className="text-[12px] text-steel mt-1 font-medium">{s.name}</p>
                    <div className="h-0.5 bg-bone rounded-xs mt-2 overflow-hidden">
                      <div className={`h-full rounded-xs ${bgClass}`} style={{ width: `${s.score}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* ── Tabs ────────────────────────────────────────────────────── */}
        <div className="score-tabs flex border-b border-bone mb-6 overflow-x-auto no-print">
          {TABS.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-5 py-3 text-[14px] font-medium border-none border-b-2 bg-transparent cursor-pointer whitespace-nowrap capitalize transition-all ${
                activeTab === tab
                  ? 'border-b-cobalt text-cobalt font-semibold'
                  : 'border-b-transparent text-steel hover:text-navy'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* ── Tab: Overview ─────────────────────────────────────────── */}
        {activeTab === 'overview' && (
          <div className="flex flex-col gap-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Strengths */}
              <div className="bg-white border border-bone rounded-3xl p-6 shadow-sm">
                <h2 className="text-xl font-semibold leading-tight text-navy mb-5 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-success inline-block" />
                  Strengths
                </h2>
                {strengths.length > 0 ? (
                  <div className="flex flex-col gap-3">
                    {strengths.map((s, i) => (
                      <div key={i} className="flex gap-3 items-start">
                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="text-success shrink-0 mt-0.5"><path d="M2 7L5 10L12 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                        <p className="text-[14px] text-navy-60 leading-relaxed">{s}</p>
                      </div>
                    ))}
                  </div>
                ) : <p className="text-[14px] text-steel">No strengths captured.</p>}
              </div>

              {/* Improvements */}
              <div className="bg-white border border-bone rounded-3xl p-6 shadow-sm">
                <h2 className="text-xl font-semibold leading-tight text-navy mb-5 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-warning inline-block" />
                  Areas to improve
                </h2>
                {improvements.length > 0 ? (
                  <div className="flex flex-col gap-3">
                    {improvements.map((s, i) => (
                      <div key={i} className="flex gap-3 items-start">
                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="text-warning shrink-0 mt-0.5"><path d="M7 4V8M7 10.5V11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/><path d="M1.5 12.5L7 1.5L12.5 12.5H1.5Z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round"/></svg>
                        <p className="text-[14px] text-navy-60 leading-relaxed">{s}</p>
                      </div>
                    ))}
                  </div>
                ) : <p className="text-[14px] text-steel">No improvement areas captured.</p>}
              </div>
            </div>

            {barData.length > 0 && (
              <div className="bg-white border border-bone rounded-3xl p-6 shadow-sm" id="report-score-bar">
                <h2 className="text-xl font-semibold leading-tight text-navy mb-5">Score per question</h2>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={barData}>
                    <CartesianGrid strokeDasharray="4 4" stroke="var(--bone)" />
                    <XAxis dataKey="name" tick={{ fill: 'var(--steel)', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 100]} tick={{ fill: 'var(--steel)', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip {...tooltipStyle} />
                    <Bar dataKey="score" fill="var(--cobalt)" fillOpacity={0.8} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}

            {Number.isFinite(report.grammarScore) && (
              <section className="bg-white border border-bone rounded-3xl p-6 shadow-sm flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold text-navy">Grammar</h2>
                  <p className="mt-1 text-sm text-steel">Private language feedback. Only you see this score on your report.</p>
                </div>
                <span className="text-2xl font-semibold tabular-nums text-navy">{report.grammarScore}<span className="text-sm text-steel"> / 100</span></span>
              </section>
            )}

            {behaviorInsights && (
              <div className="bg-white border border-bone rounded-3xl p-6 shadow-sm" id="report-behavior">
                <h2 className="text-xl font-semibold leading-tight text-navy mb-5">Behavioral signals</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {[
                    { label: 'Speech confidence', value: behaviorInsights.averageSpeechConfidence ? `${behaviorInsights.averageSpeechConfidence}%` : '—' },
                    { label: 'Avg. pauses', value: behaviorInsights.averagePauses ?? '—' },
                    { label: 'Total speech time', value: behaviorInsights.totalSpeechDuration ? `${behaviorInsights.totalSpeechDuration}s` : '—' },
                  ].map(({ label, value }) => (
                    <div key={label} className="p-5 rounded-2xl bg-surface-3 border border-bone text-center">
                      <p className="font-display text-[30px] font-normal text-cobalt mb-1 leading-none">{value}</p>
                      <p className="text-[12px] text-steel font-medium">{label}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── Tab: Transcript ────────────────────────────────────────── */}
        {activeTab === 'transcript' && (
          <div className="flex flex-col gap-3">
            {answers.length > 0 ? answers.map((answer, i) => (
              <AnswerCard key={i} answer={answer} idx={i} />
            )) : (
              <div className="text-center p-16 text-steel">
                <p>No answers recorded for this session.</p>
              </div>
            )}
          </div>
        )}

        {/* ── Tab: Skill Analysis ─────────────────────────────────────── */}
        {activeTab === 'skill analysis' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white border border-bone rounded-3xl p-6 shadow-sm" id="report-radar">
              <h2 className="text-xl font-semibold leading-tight text-navy mb-5">Skill radar</h2>
              {radarData.length > 0 ? (
                <ResponsiveContainer width="100%" height={280}>
                  <RadarChart cx="50%" cy="50%" outerRadius="75%" data={radarData}>
                    <PolarGrid stroke="var(--bone)" />
                    <PolarAngleAxis dataKey="subject" tick={{ fill: 'var(--steel)', fontSize: 10, fontFamily: 'var(--font-body)' }} />
                    <Radar name="Score" dataKey="score" stroke="var(--cobalt)" fill="var(--cobalt)" fillOpacity={0.1} strokeWidth={2} />
                  </RadarChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-[14px] text-steel text-center p-12">No skill data</p>
              )}
            </div>

            <div className="bg-white border border-bone rounded-3xl p-6 shadow-sm" id="report-skill-bars">
              <h2 className="text-xl font-semibold leading-tight text-navy mb-5">Skill breakdown</h2>
              {skills.length > 0 ? (
                <div className="flex flex-col gap-4">
                  {skills.map((s) => <SkillBar key={s.name} name={s.name} score={s.score} />)}
                </div>
              ) : (
                <p className="text-[14px] text-steel text-center p-12">No skill data</p>
              )}
            </div>
          </div>
        )}

        {/* ── Tab: Insights ────────────────────────────────────────────── */}
        {activeTab === 'insights' && (
          <div className="flex flex-col gap-6">
            <div className="bg-white border border-bone rounded-3xl p-6 shadow-sm" id="report-insights">
              <h2 className="text-xl font-semibold leading-tight text-navy mb-6">Detailed insights</h2>
              {summary ? (
                <div className="text-[14px] text-navy-60 leading-[1.85]">
                  {summary.split('\n').map((para, i) => para.trim() && (
                    <p key={i} className="mb-4 last:mb-0">{para}</p>
                  ))}
                </div>
              ) : (
                <p className="text-[14px] text-steel">No detailed insights for this session.</p>
              )}
            </div>

            {recommendedResources.length > 0 && (
              <div className="bg-white border border-bone rounded-3xl p-6 shadow-sm">
                <h2 className="text-xl font-semibold leading-tight text-navy mb-4">Recommended resources</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {recommendedResources.map((res, idx) => (
                    <a
                      key={idx}
                      href={res.url || '#'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-4 rounded-2xl border border-bone bg-surface-3 no-underline hover:border-cobalt transition-colors flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-[14px] font-semibold text-navy truncate">{res.title}</p>
                        <p className="text-[11px] text-steel uppercase font-mono mt-0.5">{res.type || 'article'}</p>
                      </div>
                      <span className="text-cobalt text-xs font-semibold shrink-0">Open →</span>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
