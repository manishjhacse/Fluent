'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../../context/AuthContext.js';
import CommandRail from '../../../components/CommandRail.js';
import api from '../../../services/api.js';
import toast from '../../../components/Toaster.js';

/* ─── Configuration data ─────────────────────────────────────────────────── */

const ROLES = [
  { value: 'Frontend Engineer', desc: 'React, UI architecture, performance' },
  { value: 'Backend Developer', desc: 'APIs, databases, system design' },
  { value: 'Fullstack Developer', desc: 'End-to-end product engineering' },
  { value: 'DevOps Specialist', desc: 'CI/CD, cloud, infrastructure' },
  { value: 'Systems Engineer', desc: 'Low-level, OS, performance' },
  { value: 'Data Engineer', desc: 'Pipelines, warehouses, Spark' },
  { value: 'Machine Learning Engineer', desc: 'ML systems, model deployment' },
  { value: 'Mobile Developer', desc: 'iOS, Android, React Native' },
  { value: 'Security Engineer', desc: 'Pen testing, secure systems' },
  { value: 'Product Manager', desc: 'Strategy, roadmaps, PRDs' },
];

const LEVELS = [
  { value: 'Junior', years: '0–2 yrs' },
  { value: 'Mid-Level', years: '2–5 yrs' },
  { value: 'Senior', years: '5–8 yrs' },
  { value: 'Lead', years: '8+ yrs' },
];

const TYPES = [
  { value: 'conceptual', label: 'Conceptual', desc: 'Experience, technical decisions and teamwork' },
  { value: 'coding', label: 'Coding', desc: '3–5 hands-on exercises in the code editor' },
  { value: 'hybrid', label: 'Hybrid', desc: 'Discussion questions and 2 coding exercises' },
];

const DIFFICULTIES = [
  { value: 'easy', label: 'Easy · 2 credits', time: '20 min', exercises: 3, questions: 7, desc: 'Core skills and straightforward examples' },
  { value: 'medium', label: 'Medium · 2 credits', time: '30 min', exercises: 4, questions: 7, desc: 'Applied skills and real decisions' },
  { value: 'hard', label: 'Hard · 3 credits', time: '45 min', exercises: 5, questions: 10, desc: 'Complex scenarios and trade-offs' },
];

const COMPANIES = [
  { value: 'FAANG', label: 'FAANG', desc: 'Bar-raising depth, algorithms, system design' },
  { value: 'High-Growth Startup', label: 'Startup', desc: 'Ownership, breadth, speed' },
  { value: 'Enterprise SaaS', label: 'Enterprise', desc: 'Architecture, process, team dynamics' },
  { value: 'Consulting / Services', label: 'Consulting', desc: 'Problem-solving, client communication' },
];

/* ─── Chip selector ──────────────────────────────────────────────────────── */

function Chip({ selected, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-3.5 py-1.5 text-[12px] font-semibold rounded-full border cursor-pointer transition-all duration-150 whitespace-nowrap ${
        selected
          ? 'border-cobalt bg-cobalt-light text-cobalt'
          : 'border-bone-dark bg-white text-steel hover:border-navy/30 hover:text-navy'
      }`}
    >
      {children}
    </button>
  );
}

/* ─── Role card ──────────────────────────────────────────────────────────── */

function RoleCard({ role, desc, selected, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`text-left p-4 rounded-2xl border cursor-pointer transition-all duration-150 w-full ${
        selected
          ? 'border-cobalt bg-cobalt-light'
          : 'border-bone bg-white hover:border-bone-dark hover:bg-surface-3'
      }`}
    >
      <p className={`text-[14px] font-semibold mb-0.5 ${selected ? 'text-cobalt' : 'text-navy'}`}>{role}</p>
      <p className={`text-[12px] ${selected ? 'text-cobalt' : 'text-steel'}`}>{desc}</p>
    </button>
  );
}

/* ─── Session Preview card ───────────────────────────────────────────────── */

function SessionPreview({ config }) {
  const difficulty = DIFFICULTIES.find((d) => d.value === config.difficulty);
  const type = TYPES.find((t) => t.value === config.type);

  return (
    <div className="bg-navy rounded-3xl p-8 text-white sticky top-8">
      <p className="font-mono text-[12px] text-white/70 tracking-[0.1em] uppercase mb-6">
        Session preview
      </p>

      {/* Role */}
      <div className="mb-6">
        <p className="font-display text-[30px] text-white font-normal leading-tight">
          {config.role || 'Select a role'}
        </p>
        {config.level && (
          <p className="text-[14px] text-white/70 mt-1">
            {config.level} level
          </p>
        )}
      </div>

      {/* Details */}
      <div className="flex flex-col gap-3 mb-6">
        {[
          { label: 'Format', value: type?.label || '—' },
          { label: 'Difficulty', value: difficulty?.label || '—' },
          { label: 'Duration', value: difficulty?.time || '—' },
          { label: 'Questions', value: difficulty ? `${config.type === 'coding' ? difficulty.exercises : difficulty.questions} questions` : '—' },
          { label: 'Company', value: config.company ? COMPANIES.find((c) => c.value === config.company)?.label || config.company : '—' },
        ].map(({ label, value }) => (
          <div key={label} className="flex justify-between items-center">
            <span className="text-[12px] text-white/70 font-medium">{label}</span>
            <span className={`text-[14px] font-medium ${value === '—' ? 'text-white/70' : 'text-white/85'}`}>
              {value}
            </span>
          </div>
        ))}
      </div>

      {/* Divider */}
      <div className="h-px bg-white/[0.06] mb-6" />

      {config.type && (
        <div className="text-sm leading-relaxed text-white/80">
          <p className="font-semibold text-white mb-2">What to expect</p>
          {config.type === 'coding' ? 'Solve one problem at a time. Submit your code for review in the final report.' : (
            <ol className="space-y-2">
              <li>1–3 · Introductions, projects and experience</li>
              {!difficulty ? <li>Choose a difficulty to see the remaining rounds.</li> : difficulty.questions === 7 ? <>
                <li>4–6 · {config.type === 'hybrid' ? 'Two coding tasks with a technical discussion in between' : 'Technical skills and problem solving'}</li>
                <li>7 · Teamwork and feedback</li>
              </> : <>
              <li>4–8 · {config.type === 'hybrid' ? 'Technical discussion and two coding tasks' : 'Technical skills and decision-making'}</li>
              <li>9–10 · Workplace scenarios and teamwork</li>
              </>}
            </ol>
          )}
          <p className="mt-4 text-xs text-white/70">Fluent uses your latest analysed resume and profile when available. Without work experience, you can draw on coursework and personal projects.</p>
        </div>
      )}
    </div>
  );
}

/* ─── Section wrapper ────────────────────────────────────────────────────── */

function Section({ title, subtitle, children }) {
  return (
    <div className="mb-10">
      <div className="mb-5">
        <h2 className="text-[17px] font-bold text-navy tracking-[-0.01em]">{title}</h2>
        {subtitle && <p className="text-[12px] text-steel mt-1">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

/* ─── Interview Setup Page ───────────────────────────────────────────────── */

export default function InterviewSetup() {
  const { isAuthenticated, loading: authLoading, subscription, reloadProfile } = useAuth();
  const router = useRouter();

  const [config, setConfig] = useState({
    role: '',
    level: '',
    type: '',
    difficulty: '',
    company: '',
  });
  const [creating, setCreating] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) router.push('/login');
  }, [isAuthenticated, authLoading, router]);

  const cost = config.difficulty === 'hard' ? 3 : 2;
  const isReady = config.role && config.level && config.type && config.difficulty;

  const handleStart = async () => {
    if (!isReady) { toast.error('Missing configuration', 'Please select a role, level, type, and difficulty.'); return; }

    const credits = subscription?.creditsRemaining ?? subscription?.credits ?? 0;
    if (credits < cost) {
      toast.error('Not enough credits', 'Check Billing for your one-time demo top-up. Real purchases are unavailable.');
      router.push('/dashboard/billing');
      return;
    }

    setCreating(true);
    try {
      const payload = {
        role: config.role,
        experienceLevel: config.level,
        type: config.type,
        difficulty: config.difficulty,
        companyType: config.company || 'General',
        voiceEnabled,
      };
      const res = await api.post('/interviews', payload);
      const id = res.data?.data?.interview?._id || res.data?.data?._id;
      if (!id) throw new Error('No interview ID returned');
      await reloadProfile().catch(() => {});
      toast.success('Session ready', 'Loading your interview arena...');
      router.push(`/interview/${id}`);
    } catch (err) {
      toast.error('Failed to create session', err.response?.data?.message || 'Please try again.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="workspace">
      <CommandRail />

      <div className="workspace-body">
        {/* Header */}
        <div className="mb-10">
          <p className="text-[12px] font-semibold text-steel tracking-[0.06em] uppercase mb-1.5">
            New session
          </p>
          <h1 className="font-display text-[40px] font-normal text-navy tracking-[-0.02em] leading-[1.1]">
            Configure your interview.
          </h1>
          <p className="text-[14px] text-steel mt-2">
            Choose a role and format to tailor the questions to your goals.
          </p>
        </div>

        {/* Two-column layout: config left, preview right */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(285px,31%)] gap-8 items-start">

          {/* Left — configuration */}
          <div>
            {/* Role */}
            <Section title="What role are you interviewing for?" subtitle="The AI will tailor every question to this exact context.">
              <select
                className="w-full rounded-xl p-3 bg-white border border-bone-dark sm:hidden"
                aria-label="Target role"
                value={config.role}
                onChange={event => setConfig(previous => ({ ...previous, role: event.target.value }))}
              >
                <option value="">Choose a role</option>
                {ROLES.map(({ value }) => <option key={value} value={value}>{value}</option>)}
              </select>
              <div className="hidden sm:grid sm:grid-cols-2 gap-3">
                {ROLES.map(({ value, desc }) => (
                  <RoleCard
                    key={value}
                    role={value}
                    desc={desc}
                    selected={config.role === value}
                    onClick={() => setConfig((c) => ({ ...c, role: value }))}
                  />
                ))}
              </div>
            </Section>

            {/* Level */}
            <Section title="Your experience level" subtitle="Be honest — the AI adjusts expectations accordingly.">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {LEVELS.map(({ value, years }) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setConfig((c) => ({ ...c, level: value }))}
                    className={`p-4 rounded-2xl border cursor-pointer text-center transition-all duration-150 ${
                      config.level === value
                        ? 'border-cobalt bg-cobalt-light'
                        : 'border-bone bg-white hover:border-bone-dark'
                    }`}
                  >
                    <p className={`text-[14px] font-semibold mb-1 ${config.level === value ? 'text-cobalt' : 'text-navy'}`}>{value}</p>
                    <p className={`text-[12px] ${config.level === value ? 'text-cobalt' : 'text-steel'}`}>{years}</p>
                  </button>
                ))}
              </div>
            </Section>

            {/* Type */}
            <Section title="Interview format" subtitle="What kind of questions should the AI focus on?">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {TYPES.map(({ value, label, desc }) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setConfig((c) => ({ ...c, type: value }))}
                    className={`text-left p-5 rounded-2xl border cursor-pointer transition-all duration-150 ${
                      config.type === value
                        ? 'border-cobalt bg-cobalt-light'
                        : 'border-bone bg-white hover:border-bone-dark'
                    }`}
                  >
                    <p className={`text-[14px] font-semibold mb-1.5 ${config.type === value ? 'text-cobalt' : 'text-navy'}`}>{label}</p>
                    <p className={`text-[12px] leading-normal ${config.type === value ? 'text-cobalt' : 'text-steel'}`}>{desc}</p>
                  </button>
                ))}
              </div>
            </Section>

            {/* Difficulty */}
            <Section title="Difficulty level" subtitle="Credits are deducted before the camera check, even if you leave early. The timer runs continuously from first join.">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {DIFFICULTIES.map(({ value, label, time, exercises, questions, desc }) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setConfig((c) => ({ ...c, difficulty: value }))}
                    className={`text-left p-5 rounded-2xl border cursor-pointer transition-all duration-150 ${
                      config.difficulty === value
                        ? 'border-cobalt bg-cobalt-light'
                        : 'border-bone bg-white hover:border-bone-dark'
                    }`}
                  >
                    <p className={`text-[14px] font-semibold mb-1 ${config.difficulty === value ? 'text-cobalt' : 'text-navy'}`}>{label}</p>
                    <p className="text-[12px] text-steel mb-2">{desc}</p>
                    <div className="flex gap-1.5 items-center">
                      <span className="inline-flex items-center px-2 py-0.5 text-[11px] font-semibold rounded-full bg-surface-3 text-steel border border-bone-dark">{time}</span>
                      <span className="inline-flex items-center px-2 py-0.5 text-[11px] font-semibold rounded-full bg-surface-3 text-steel border border-bone-dark">{config.type === 'coding' ? exercises : questions}Q</span>
                    </div>
                  </button>
                ))}
              </div>
            </Section>

            {/* Company (optional) */}
            <Section title="Company archetype" subtitle="Optional — shapes the interview style and culture.">
              <div className="flex flex-wrap gap-2">
                {COMPANIES.map(({ value, label }) => (
                  <Chip
                    key={value}
                    selected={config.company === value}
                    onClick={() => setConfig((c) => ({ ...c, company: c.company === value ? '' : value }))}
                  >
                    {label}
                  </Chip>
                ))}
              </div>
              {config.company && (
                <p className="text-[12px] text-steel mt-3">
                  {COMPANIES.find((c) => c.value === config.company)?.desc}
                </p>
              )}
            </Section>

            {/* Voice mode toggle */}
            <Section title="Video interview" subtitle="Check your camera before joining. Speak your answers or type them.">
              <div className="flex items-center gap-4 p-5 rounded-2xl border border-bone bg-white">
                <div className="flex-1">
                  <p className="text-[14px] font-semibold text-navy mb-0.5">Read questions aloud</p>
                  <p className="text-[12px] text-steel">Questions play in Indian English when available. Replay them anytime.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setVoiceEnabled(!voiceEnabled)}
                  id="voice-toggle"
                  className={`w-11 h-6 rounded-full border-none cursor-pointer relative transition-colors duration-200 shrink-0 ${
                    voiceEnabled ? 'bg-cobalt' : 'bg-bone-dark'
                  }`}
                  aria-pressed={voiceEnabled}
                  aria-label="Read questions aloud"
                >
                  <span
                    className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-all duration-200 ${
                      voiceEnabled ? 'left-[22px]' : 'left-0.5'
                    }`}
                  />
                </button>
              </div>
            </Section>

            {/* CTA */}
            <div className="pt-4 border-t border-bone">
              <button
                type="button"
                onClick={handleStart}
                disabled={!isReady || creating}
                id="setup-begin-session"
                className="w-full inline-flex items-center justify-center gap-2 px-8 py-4 text-[17px] font-semibold rounded-2xl bg-cobalt text-white border border-cobalt cursor-pointer transition-all hover:bg-cobalt-hover disabled:opacity-45 disabled:pointer-events-none"
              >
                {creating ? (
                  <><span className="inline-block w-3.5 h-3.5 border-2 border-white/25 border-t-white rounded-full animate-spin" /> Preparing your session…</>
                ) : (
                  <>
                    Begin session {config.difficulty && `· ${cost} credits`}
                    <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="M3 9H15M11 5L15 9L11 13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  </>
                )}
              </button>
              {!isReady && (
                <p className="text-[12px] text-steel text-center mt-3">
                  Select a role, level, format, and difficulty to continue
                </p>
              )}
            </div>
          </div>

          {/* Right — preview */}
          <SessionPreview config={config} />
        </div>
      </div>
    </div>
  );
}
