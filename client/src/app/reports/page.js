'use client';

import { useInterviewExpiry } from '@/services/useInterviewExpiry';

import { scheduleLoad } from '@/services/scheduleLoad';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../context/AuthContext.js';
import CommandRail from '../../components/CommandRail.js';
import api from '../../services/api.js';
import toast from '../../components/Toaster.js';

/* ─── Helpers ────────────────────────────────────────────────────────────── */

const fmtDate = (d) => {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

const scoreColor = (s) => (s >= 80 ? 'var(--success)' : s >= 60 ? 'var(--warning)' : 'var(--error)');
const scoreTextClass = (s) => (s >= 80 ? 'text-success' : s >= 60 ? 'text-warning' : 'text-error');

export default function ReportsVault() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const router = useRouter();

  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');

  const [serverNow, setServerNow] = useState(null);
  const fetchReports = useCallback(async () => {
    try {
      const res = await api.get('/interviews/history?limit=50');
      if (res.data?.data?.interviews) {
        setServerNow(res.data.data.serverNow);
        setSessions(res.data.data.interviews);
      }
    } catch {
      toast.error('Could not load reports', 'Please refresh to try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useInterviewExpiry(sessions, serverNow, fetchReports);

  useEffect(() => {
    if (!authLoading) {
      if (!isAuthenticated) router.push('/login');
      else return scheduleLoad(fetchReports);
    }
  }, [isAuthenticated, authLoading, router, fetchReports]);

  if (authLoading || loading) {
    return (
      <div className="workspace">
        <CommandRail />
        <div className="workspace-body">
          <div className="skeleton-shimmer h-[100px] rounded-3xl mb-6" />
          <div className="skeleton-shimmer h-[300px] rounded-3xl" />
        </div>
      </div>
    );
  }

  const filtered = sessions.filter((s) => {
    const matchSearch = !searchQuery.trim() || s.role?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchStatus = filterStatus === 'all' || s.status === filterStatus;
    return matchSearch && matchStatus;
  });

  const completedSessions = sessions.filter((s) => s.status === 'completed');
  const completedCount = completedSessions.length;
  const scoredSessions = completedSessions.filter((s) => typeof (s.overallScore ?? s.score) === 'number');
  const avgScore = scoredSessions.length > 0
    ? Math.round(scoredSessions.reduce((acc, s) => acc + (s.overallScore ?? s.score ?? 0), 0) / scoredSessions.length)
    : 0;

  return (
    <div className="workspace">
      <CommandRail />

      <div className="workspace-body page-enter">
        {/* Header */}
        <div className="flex items-start justify-between gap-6 mb-10 flex-wrap">
          <div>
            <p className="text-[12px] font-semibold text-steel tracking-[0.06em] uppercase mb-1.5">
              Practice history
            </p>
            <h1 className="font-display text-[40px] font-normal text-navy tracking-[-0.02em] leading-[1.1]">
              Interview reports
            </h1>
            <p className="text-[14px] text-steel mt-2">
              Review past mock interview reports, AI evaluations, skill breakdowns, and performance trends.
            </p>
          </div>

          <Link
            href="/dashboard/interview-setup"
            id="reports-new-session"
            className="inline-flex items-center justify-center gap-2 px-7 py-3.5 text-[15px] font-semibold rounded-2xl bg-cobalt text-white border border-cobalt no-underline transition-all hover:bg-cobalt-hover"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.3"/>
              <path d="M6.5 5.5L11 8L6.5 10.5V5.5Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"/>
            </svg>
            Start new session
          </Link>
        </div>

        {/* Top metrics bar */}
        <div className="bg-white border border-bone rounded-3xl shadow-sm p-0 mb-8 overflow-hidden">
          <div className="report-totals grid grid-cols-3">
            <div className="text-center p-5 border-b sm:border-b-0 sm:border-r border-bone">
              <p className="font-display text-[30px] font-normal text-navy leading-none">
                {sessions.length}
              </p>
              <p className="text-[12px] text-steel mt-1 font-medium">Sessions</p>
            </div>
            <div className="text-center p-5 border-b sm:border-b-0 sm:border-r border-bone">
              <p className="font-display text-[30px] font-normal text-navy leading-none">
                {completedCount}
              </p>
              <p className="text-[12px] text-steel mt-1 font-medium">Completed</p>
            </div>
            <div className="text-center p-5">
              <p className={`font-display text-[30px] font-normal leading-none ${scoreTextClass(avgScore)}`}>
                {avgScore}%
              </p>
              <p className="text-[12px] text-steel mt-1 font-medium">Average Score</p>
            </div>
          </div>
        </div>

        {/* Filter bar & list */}
        <div className="bg-white border border-bone rounded-3xl p-6 shadow-sm">
          <div className="flex items-center justify-between gap-4 mb-6 flex-wrap">
            <h2 className="text-xl font-semibold leading-tight text-navy">All interviews</h2>

            <div className="session-filters">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by role…"
                aria-label="Search by role"
                id="reports-search"
                className="px-3 py-1.5 text-[12px] border border-bone-dark rounded-lg outline-none bg-white text-navy w-[180px] placeholder:text-steel-light focus:border-cobalt"
              />

              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                aria-label="Interview status"
                id="reports-filter-status"
                className="py-1.5 pl-2.5 pr-7 text-[12px] border border-bone-dark rounded-lg outline-none bg-white text-navy appearance-none cursor-pointer focus:border-cobalt"
                style={{
                  backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10' viewBox='0 0 10 10'%3E%3Cpath d='M2 3.5L5 6.5L8 3.5' stroke='%236B7A8D' stroke-width='1.2' stroke-linecap='round' stroke-linejoin='round' fill='none'/%3E%3C/svg%3E")`,
                  backgroundRepeat: 'no-repeat',
                  backgroundPosition: 'right 0.5rem center',
                }}
              >
                <option value="all" className="bg-white text-navy">All Statuses</option>
                <option value="completed" className="bg-white text-navy">Completed</option>
                <option value="stopped" className="bg-white text-navy">Stopped</option>
                <option value="active" className="bg-white text-navy">Active</option>
              </select>
            </div>
          </div>

          {/* Grid of scorecards */}
          {filtered.length > 0 ? (
            <div className="flex flex-col gap-3">
              {filtered.map((session) => {
                const score = session.overallScore ?? session.score;
                const hasReport = ['completed', 'stopped'].includes(session.status);
                const statusBadgeClasses = session.status === 'completed'
                  ? 'bg-success-light text-success border border-success-pale'
                  : session.status === 'active'
                    ? 'bg-warning-light text-warning border border-warning-pale'
                    : 'bg-surface-3 text-steel border border-bone-dark';
                const statusLabel = session.status === 'stopped' ? `Stopped · ${session.answeredQuestions}/${session.totalQuestions} answered`
                  : session.status === 'active' ? 'Rejoin' : hasReport ? 'Completed' : 'Scheduled';

                return (
                  <Link
                    key={session._id}
                    href={hasReport ? `/reports/${session._id}` : `/interview/${session._id}`}
                    className="no-underline block"
                  >
                    <div className="report-entry flex items-center justify-between gap-4 p-5 rounded-2xl border border-bone bg-white transition-all duration-150 cursor-pointer hover:bg-surface-3 hover:border-bone-dark flex-wrap">
                      <div className="flex items-center gap-5">
                        {/* Score Circle */}
                        <div
                          className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 border ${
                            Number.isFinite(score) ? '' : 'bg-surface-3 border-bone'
                          }`}
                          style={Number.isFinite(score) ? { backgroundColor: `color-mix(in srgb, ${scoreColor(score)} 8%, transparent)`, borderColor: scoreColor(score) } : undefined}
                        >
                          {Number.isFinite(score) ? (
                            <span className={`font-mono text-[14px] font-semibold ${scoreTextClass(score)}`}>
                              {score}
                            </span>
                          ) : hasReport ? <span>&mdash;</span> : (
                            <div className="w-2.5 h-2.5 rounded-full bg-cobalt" />
                          )}
                        </div>

                        {/* Title & metadata */}
                        <div>
                          <h3 className="text-[14px] font-semibold text-navy mb-1">
                            {session.role || 'Interview Session'}
                          </h3>
                          <p className="text-[12px] text-steel">
                            {session.type || 'Conceptual'} · {session.difficulty || 'Medium'} · {fmtDate(session.createdAt || session.scheduledAt)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 text-[12px] font-semibold rounded-full ${statusBadgeClasses}`}>
                          {statusLabel}
                        </span>

                        <div className="flex items-center gap-1.5 text-[12px] font-semibold text-cobalt">
                          {hasReport ? 'View Scorecard' : session.status === 'active' ? 'Rejoin interview' : 'Start interview'}
                          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                            <path d="M4 2L10 7L4 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        </div>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-16 px-4">
              <div className="w-12 h-12 rounded-2xl bg-cobalt-light flex items-center justify-center mx-auto mb-4">
                <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
                  <circle cx="11" cy="11" r="8.5" stroke="var(--cobalt)" strokeWidth="1.5"/>
                  <path d="M7.5 11L9.5 13L14.5 8" stroke="var(--cobalt)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <p className="text-[14px] font-semibold text-navy mb-1.5">
                {searchQuery || filterStatus !== 'all' ? 'No matching reports found' : 'No interview scorecards yet'}
              </p>
              <p className="text-[12px] text-steel mb-5">
                {searchQuery || filterStatus !== 'all' ? 'Try adjusting your search query or filters.' : 'Complete your first mock session to generate an AI scorecard.'}
              </p>
              <Link
                href="/dashboard/interview-setup"
                className="inline-flex items-center justify-center px-3.5 py-2 text-[12px] font-semibold rounded-lg bg-cobalt text-white border border-cobalt no-underline hover:bg-cobalt-hover"
              >
                Start a session →
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
