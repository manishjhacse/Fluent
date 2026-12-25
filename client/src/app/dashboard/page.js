'use client';

import { useInterviewExpiry } from '@/services/useInterviewExpiry';

import { CirclePlay, FileText, BarChart3, Plus, Trash2 } from 'lucide-react';
import { scheduleLoad } from '@/services/scheduleLoad';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../context/AuthContext.js';
import CommandRail from '../../components/CommandRail.js';
import api from '../../services/api.js';
import toast from '../../components/Toaster.js';
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
} from 'recharts';

/* ─── Helpers ────────────────────────────────────────────────────────────── */

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
};

const fmtDate = (d) => {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

const scoreColor = (s) => s >= 80 ? 'var(--success)' : s >= 60 ? 'var(--warning)' : 'var(--error)';
const scoreTextClass = (s) => s >= 80 ? 'text-success' : s >= 60 ? 'text-warning' : 'text-error';
const scoreBgBorderStyle = (s) => ({
  backgroundColor: `color-mix(in srgb, ${scoreColor(s)} 8%, transparent)`,
  borderColor: scoreColor(s),
});

/* ─── Skeleton ───────────────────────────────────────────────────────────── */

function DashSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <div className="skeleton-shimmer h-[100px] rounded-3xl" />
      <div className="grid grid-cols-1 lg:grid-cols-[2fr_1fr] gap-6">
        <div className="skeleton-shimmer h-[280px] rounded-3xl" />
        <div className="skeleton-shimmer h-[280px] rounded-3xl" />
      </div>
      <div className="skeleton-shimmer h-[200px] rounded-3xl" />
    </div>
  );
}

/* ─── Stat tile ──────────────────────────────────────────────────────────── */

function StatTile({ value, label, trend }) {
  return (
    <div className="text-center p-5 border-bone">
      <p className="font-display text-[30px] font-normal text-navy leading-none">
        {value ?? '—'}
      </p>
      <p className="text-[12px] text-steel mt-1 font-medium">{label}</p>
      {trend && (
        <p className="text-[11px] text-success mt-0.5 font-semibold">{trend}</p>
      )}
    </div>
  );
}

/* ─── Session row ────────────────────────────────────────────────────────── */

function SessionRow({ session }) {
  const score = session.overallScore ?? session.score;
  const hasReport = ['completed', 'stopped'].includes(session.status);
  const hasScore = hasReport && Number.isFinite(score);
  const label = session.status === 'stopped' ? `Stopped · ${session.answeredQuestions}/${session.totalQuestions} answered`
    : session.status === 'active' ? 'Rejoin' : hasReport ? 'Completed' : 'Scheduled';
  const badgeClasses = session.status === 'completed'
    ? 'bg-success-light text-success border border-success-pale'
    : session.status === 'active'
      ? 'bg-warning-light text-warning border border-warning-pale'
      : 'bg-surface-3 text-steel border border-bone-dark';

  return (
    <Link
      href={hasReport ? `/reports/${session._id}` : `/interview/${session._id}`}
      className="no-underline block"
    >
      <div className="session-entry flex items-center gap-4 px-5 py-3.5 rounded-2xl border border-transparent transition-all duration-150 cursor-pointer hover:bg-surface-3 hover:border-bone">
        {/* Score circle */}
        <div
          className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 border ${
            hasScore ? '' : 'bg-surface-3 border-bone'
          }`}
          style={hasScore ? scoreBgBorderStyle(score) : undefined}
        >
          {hasScore ? (
            <span className={`font-mono text-[11px] font-bold ${scoreTextClass(score)}`}>
              {score}
            </span>
          ) : hasReport ? (
            <span className="text-steel" aria-label="Score unavailable">—</span>
          ) : (
            <div className="w-2 h-2 rounded-full bg-cobalt" />
          )}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <p className="text-[14px] font-semibold text-navy mb-0.5">
            {session.role || 'Interview Session'}
          </p>
          <p className="text-[12px] text-steel">
            {session.difficulty && `${session.difficulty} · `}{session.type || 'Hybrid'} · {fmtDate(session.createdAt || session.scheduledAt)}
          </p>
        </div>

        <span className={`inline-flex items-center px-2.5 py-0.5 text-[12px] font-semibold rounded-full ${badgeClasses}`}>
          {label}
        </span>

        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="text-steel-light shrink-0">
          <path d="M4 2L10 7L4 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </div>
    </Link>
  );
}

/* ─── Dashboard ──────────────────────────────────────────────────────────── */

export default function Dashboard() {
  const { user, subscription, isAuthenticated, loading: authLoading } = useAuth();
  const router = useRouter();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showAllSkills, setShowAllSkills] = useState(false);

  const fetchDashboard = useCallback(async () => {
    try {
      const res = await api.get('/analytics/dashboard');
      if (res.data?.data) setData(res.data.data);
    } catch {
      toast.error('Could not load analytics', 'Please refresh to try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useInterviewExpiry(data?.ongoing, data?.serverNow, fetchDashboard);

  useEffect(() => {
    if (!authLoading) {
      if (!isAuthenticated) router.push('/login');
      else if (user && !user.onboardingCompleted) router.push('/onboarding');
      else return scheduleLoad(fetchDashboard);
    }
  }, [isAuthenticated, authLoading, user, router, fetchDashboard]);

  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);

  async function saveTask(method, taskId, body) {
    if (saving) return;
    setSaving(true);
    try {
      const url = taskId ? '/analytics/todos/' + taskId : '/analytics/todos';
      const response = await api({ method, url, data: body });
      setData(previous => ({ ...previous, todos: response.data.data.todos }));
      if (method === 'post') setDraft('');
    } catch (error) {
      toast.error('Could not save changes', error.response?.data?.message || 'Please try again.');
    } finally {
      setSaving(false);
    }
  }

  if (authLoading || loading) {
    return (
      <div className="workspace">
        <CommandRail />
        <div className="workspace-body"><DashSkeleton /></div>
      </div>
    );
  }

  const {
    summary = {},
    skillsTracking = [],
    weeklyProgress = [],
    recentInterviews = [],
    todos = [],
  } = data || {};

  const filtered = recentInterviews.filter((m) => {
    const matchSearch = !searchQuery.trim() || m.role?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchStatus = statusFilter === 'all' || m.status === statusFilter;
    return matchSearch && matchStatus;
  }).slice(0, 8);

  const latestCompleted = recentInterviews.find(session => session.status === 'completed');
  const rankedSkills = [...skillsTracking].sort((a, b) => b.level - a.level);
  const visibleSkills = showAllSkills ? rankedSkills : rankedSkills.slice(0, 5);

  const tooltipStyle = {
    contentStyle: { background: 'var(--white)', border: '1px solid var(--bone)', borderRadius: '10px', color: 'var(--navy)', fontFamily: 'var(--font-body)', fontSize: '0.78rem', boxShadow: '0 4px 12px rgba(15,25,35,0.08)' },
    cursor: { stroke: 'var(--bone)' },
  };

  const firstName = user?.name?.split(' ')[0] || 'there';
  const credits = subscription?.creditsRemaining ?? subscription?.credits ?? 0;

  return (
    <div className="workspace">
      <CommandRail />

      <div className="workspace-body page-enter">

        {/* ── Page header ────────────────────────────────────────────────── */}
        <div className="flex items-start justify-between gap-6 mb-10 flex-wrap">
          <div>
            <p className="text-[12px] font-semibold text-steel tracking-[0.06em] uppercase mb-1.5">
              {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
            </p>
            <h1 className="font-display text-[40px] font-normal text-navy tracking-[-0.02em] leading-[1.1]">
              {greeting()}, {firstName}.
            </h1>
          </div>

          <Link
            href="/dashboard/interview-setup"
            id="dash-start-session"
            className="inline-flex items-center justify-center gap-2 px-7 py-3.5 text-[15px] font-semibold rounded-2xl bg-cobalt text-white border border-cobalt no-underline transition-all duration-200 hover:bg-cobalt-hover hover:-translate-y-px shadow-sm"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.3"/><path d="M6.5 5.5L11 8L6.5 10.5V5.5Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"/></svg>
            Start new session
          </Link>
        </div>

        {/* ── Top stats strip ─────────────────────────────────────────────── */}
        {data?.ongoing?.map(session => (
          <Link key={session._id} href={`/interview/${session._id}`}
            className="mb-5 flex items-center justify-between flex-wrap gap-4 bg-white border border-cobalt rounded-2xl p-5 no-underline">
            <div>
              <div className="font-semibold text-navy">{session.role} &middot; Interview in progress</div>
              <div className="text-sm text-steel mt-1">Ends at {new Date(session.expiresAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })} local time. No extra credits to rejoin.</div>
            </div>
            <span className="bg-cobalt text-white px-5 py-3 rounded-xl font-semibold">Rejoin interview &rarr;</span>
          </Link>
        ))}

        <div className="bg-white border border-bone rounded-3xl shadow-sm p-0 mb-6 overflow-hidden" id="dash-stats-strip">
          <div className="grid grid-cols-2 sm:grid-cols-4">
            <StatTile value={`${summary.practiceStreak ?? 0}d`} label="Practice streak" />
            <StatTile value={`${summary.averageScore ?? 0}%`} label="Average score" trend={summary.scoreTrend ? `+${summary.scoreTrend}% this week` : undefined} />
            <StatTile value={summary.totalInterviews ?? 0} label="Sessions completed" />
            <div className="text-center p-5">
              <p className={`font-display text-[30px] font-normal leading-none ${credits > 0 ? 'text-cobalt' : 'text-error'}`}>
                {credits}
              </p>
              <p className="text-[12px] text-steel mt-1 font-medium">
                Credits remaining
              </p>
              {credits <= 2 && (
                <Link href="/dashboard/billing" className="text-[11px] text-cobalt font-semibold no-underline mt-0.5 block hover:underline">
                  View credits →
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* ── Main content: 2 columns ─────────────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_32%] gap-6 items-start">

          <div className="flex min-w-0 flex-col gap-4 lg:gap-[22px]">
            <div className="bg-white border border-bone rounded-3xl p-6 shadow-sm stagger-1" id="dash-sessions">
              <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
                <h2 className="text-xl font-semibold leading-tight text-navy">Recent sessions</h2>
                <div className="session-filters">
                  {/* Search */}
                  <div className="relative">
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="absolute left-2.5 top-1/2 -translate-y-1/2 text-steel-light pointer-events-none">
                      <circle cx="6" cy="6" r="4" stroke="currentColor" strokeWidth="1.3"/>
                      <path d="M9 9L12 12" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
                    </svg>
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Filter by role…"
                      aria-label="Filter sessions by role"
                      id="dash-search"
                      className="py-1.5 pr-3 pl-8 text-[12px] border border-bone-dark rounded-lg outline-none bg-white text-navy w-40 transition-colors placeholder:text-steel-light focus:border-cobalt"
                    />
                  </div>
                  {/* Status filter */}
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    aria-label="Session status"
                    id="dash-status-filter"
                    className="py-1.5 pl-2.5 pr-7 text-[12px] border border-bone-dark rounded-lg outline-none bg-white text-navy appearance-none cursor-pointer focus:border-cobalt"
                    style={{
                      backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10' viewBox='0 0 10 10'%3E%3Cpath d='M2 3.5L5 6.5L8 3.5' stroke='%236B7A8D' stroke-width='1.2' stroke-linecap='round' stroke-linejoin='round' fill='none'/%3E%3C/svg%3E")`,
                      backgroundRepeat: 'no-repeat',
                      backgroundPosition: 'right 0.5rem center',
                    }}
                  >
                    <option value="all" className="bg-white text-navy">All</option>
                    <option value="completed" className="bg-white text-navy">Completed</option>
                    <option value="stopped" className="bg-white text-navy">Stopped</option>
                    <option value="active" className="bg-white text-navy">Active</option>
                  </select>
                </div>
              </div>

              {filtered.length > 0 ? (
                <div className="flex flex-col gap-1">
                  {filtered.map((session) => (
                    <SessionRow key={session._id} session={session} />
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 px-4">
                  <div className="w-12 h-12 rounded-2xl bg-cobalt-light flex items-center justify-center mx-auto mb-4">
                    <svg width="22" height="22" viewBox="0 0 22 22" fill="none"><circle cx="11" cy="11" r="8.5" stroke="var(--cobalt)" strokeWidth="1.5"/><path d="M7.5 11L9.5 13L14.5 8" stroke="var(--cobalt)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  </div>
                  <p className="text-[14px] font-semibold text-navy mb-1.5">
                    {searchQuery || statusFilter !== 'all' ? 'No matching sessions' : 'No sessions yet'}
                  </p>
                  <p className="text-[12px] text-steel mb-5">
                    {searchQuery || statusFilter !== 'all' ? 'Try adjusting your filters.' : 'Your first session is one click away.'}
                  </p>
                  <Link
                    href="/dashboard/interview-setup"
                    id="dash-empty-cta"
                    className="inline-flex items-center justify-center px-3.5 py-2 text-[12px] font-semibold rounded-lg bg-cobalt text-white border border-cobalt no-underline hover:bg-cobalt-hover"
                  >
                    Start a session
                  </Link>
                </div>
              )}
            </div>

            {weeklyProgress.length > 0 && (
              <div className="bg-white border border-bone rounded-3xl p-6 shadow-sm stagger-4" id="dash-progress-chart">
                <div className="flex items-center justify-between flex-wrap gap-2 mb-5">
                  <h2 className="text-xl font-semibold leading-tight text-navy">Performance over time</h2>
                  <span className="inline-flex items-center px-2.5 py-0.5 text-[12px] font-semibold rounded-full bg-cobalt-light text-cobalt border border-cobalt-pale">
                    Last 7 days
                  </span>
                </div>
                <ResponsiveContainer width="100%" height={200}>
                  <LineChart data={weeklyProgress}>
                    <CartesianGrid strokeDasharray="4 4" stroke="var(--bone)" />
                    <XAxis dataKey="day" tick={{ fill: 'var(--steel)', fontSize: 11, fontFamily: 'var(--font-body)' }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 100]} tick={{ fill: 'var(--steel)', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip {...tooltipStyle} />
                    <Line type="monotone" dataKey="score" stroke="var(--cobalt)" strokeWidth={2.5} dot={{ fill: 'var(--cobalt)', r: 4, strokeWidth: 0 }} activeDot={{ r: 6, fill: 'var(--cobalt)', strokeWidth: 2, stroke: '#fff' }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}

            <section className="bg-white border border-bone rounded-3xl p-6 shadow-sm" aria-labelledby="todo-title">
              <div className="flex justify-between items-center gap-3 mb-5">
                <h2 className="text-xl font-semibold text-navy" id="todo-title">My to-do list</h2>
                <span className="text-sm text-steel" aria-live="polite">
                  {todos.length > 0 && (todos.filter(task => task.isCompleted).length + ' of ' + todos.length + ' done')}
                </span>
              </div>
              <form className="flex gap-2" onSubmit={event => {
                event.preventDefault();
                if (draft.trim()) saveTask('post', null, { title: draft.trim() });
              }}>
                <input className="min-w-0 flex-1 rounded-xl border border-bone-dark px-3 text-navy focus:border-cobalt"
                  aria-label="New task" placeholder="Add a task" maxLength={200} required readOnly={saving}
                  value={draft} onChange={event => setDraft(event.target.value)} />
                <button type="submit" disabled={saving || !draft.trim()}
                  className="bg-cobalt rounded-xl text-white font-semibold flex items-center gap-1 px-4 py-2 cursor-pointer disabled:opacity-50">
                  <Plus size={17}/> Add
                </button>
              </form>
              {todos.length === 0 ? (
                <p className="text-sm text-steel mt-4">No tasks yet. Add your first task above.</p>
              ) : (
                <ul className="mt-3 divide-y divide-bone" aria-busy={saving}>
                  {todos.map(task => (
                    <li key={task._id} className="flex items-center gap-3 py-1">
                      <label className="flex flex-1 min-w-0 items-center gap-3 py-2 cursor-pointer text-sm">
                        <input type="checkbox" className="size-4 shrink-0 accent-cobalt" checked={task.isCompleted} disabled={saving}
                          onChange={event => saveTask('patch', task._id, { isCompleted: event.target.checked })}/>
                        <span className={task.isCompleted ? 'break-all line-through text-steel' : 'break-all text-navy'}>{task.title}</span>
                      </label>
                      <button type="button" disabled={saving} aria-label={'Delete ' + task.title} title="Delete task"
                        onClick={() => saveTask('delete', task._id)}
                        className="p-3 rounded-xl text-steel hover:text-error hover:bg-error-light cursor-pointer">
                        <Trash2 size={17}/>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <div className="flex min-w-0 flex-col gap-4 lg:gap-[22px]">
            <div className="bg-white border border-bone rounded-3xl p-6 shadow-sm stagger-2" id="dash-skills">
              <h2 className="text-xl font-semibold leading-tight text-navy mb-4">Skill snapshot</h2>
              {rankedSkills.length > 0 ? (
                <>
                  <ul id="skill-levels" aria-label="Skills by score" tabIndex={showAllSkills ? 0 : undefined}
                    className={`space-y-4 ${showAllSkills ? 'max-h-96 overflow-y-auto pr-3' : ''}`}>
                    {visibleSkills.map(({ _id, skill, level }) => (
                      <li key={_id || skill}>
                        <div className="flex items-start justify-between gap-3 text-sm font-medium mb-1.5">
                          <span className="min-w-0 [overflow-wrap:anywhere] text-navy">{skill}</span>
                          <span className="shrink-0 tabular-nums text-steel">{Math.round(level)}%</span>
                        </div>
                        <div aria-hidden="true" className="h-1.5 rounded-full bg-surface-3 overflow-hidden">
                          <div className="h-full rounded-full bg-cobalt" style={{ width: `${level}%` }} />
                        </div>
                      </li>
                    ))}
                  </ul>
                  {rankedSkills.length > 5 && (
                    <button type="button" aria-expanded={showAllSkills} aria-controls="skill-levels"
                      onClick={() => setShowAllSkills(value => !value)}
                      className="mt-4 py-2 text-sm font-semibold text-cobalt cursor-pointer hover:underline">
                      {showAllSkills ? 'Show top 5' : `View all ${rankedSkills.length} skills`}
                    </button>
                  )}
                </>
              ) : (
                <p className="text-sm text-steel">Complete an interview to see your skill scores.</p>
              )}
            </div>

            {/* Quick actions */}
            <div className="bg-white border border-bone rounded-3xl p-6 shadow-sm stagger-3" id="dash-quick-actions">
              <h2 className="text-xl font-semibold leading-tight text-navy mb-4">Quick actions</h2>
              <div className="flex flex-col gap-2">
                {[
                  { href: '/dashboard/interview-setup', label: 'Start new session', Icon: CirclePlay },
                  { href: '/dashboard/resume', label: 'Analyze resume', Icon: FileText },
                  { href: latestCompleted ? `/reports/${latestCompleted._id}` : '/reports', label: latestCompleted ? 'View last report' : 'View reports', Icon: BarChart3 },
                ].map(({ href, label, Icon }) => (
                  <Link
                    key={label}
                    href={href}
                    className="flex items-center gap-3 px-4 py-3 rounded-xl border border-bone no-underline transition-all duration-150 hover:bg-surface-3 hover:border-bone-dark"
                  >
                    <span className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs shrink-0 bg-cobalt-light text-cobalt`}>
                      <Icon size={16} strokeWidth={1.8} />
                    </span>
                    <span className="text-[14px] font-medium text-navy">{label}</span>
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className="ml-auto text-steel-light">
                      <path d="M2 6H10M7 3L10 6L7 9" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
