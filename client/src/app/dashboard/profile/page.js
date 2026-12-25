'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../../context/AuthContext.js';
import CommandRail from '../../../components/CommandRail.js';
import api from '../../../services/api.js';
import toast from '../../../components/Toaster.js';

/* ─── Helpers ────────────────────────────────────────────────────────────────── */

function SectionCard({ title, icon, children }) {
  return (
    <div className="bg-white border border-bone rounded-3xl p-6 shadow-sm">
      <div className="flex items-center gap-2.5 mb-5 pb-3 border-b border-bone">
        <span className="text-cobalt">{icon}</span>
        <p className="text-xs font-bold tracking-[0.06em] uppercase text-navy">
          {title}
        </p>
      </div>
      {children}
    </div>
  );
}

function FormRow({ label, children }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-[auto_1fr] gap-2 sm:gap-6 items-start mb-4 last:mb-0">
      <label className="text-[12px] font-bold tracking-[0.07em] uppercase text-steel sm:pt-3 min-w-[120px] whitespace-nowrap">
        {label}
      </label>
      <div>{children}</div>
    </div>
  );
}

function ArrayCard({ onRemove, children }) {
  return (
    <div className="p-4 rounded-xl border border-bone bg-surface-3 relative mb-3">
      <button
        type="button"
        onClick={onRemove}
        className="absolute top-3 right-3 w-[22px] h-[22px] rounded-md border border-bone-dark bg-white text-steel flex items-center justify-center cursor-pointer transition-colors duration-150 text-xs hover:text-error hover:border-error-pale"
      >
        ✕
      </button>
      {children}
    </div>
  );
}

const inputClass =
  'w-full px-4 py-3 text-[14px] text-navy bg-white border border-bone-dark rounded-xl outline-none transition-all placeholder:text-steel-light hover:border-mist focus:border-cobalt focus:ring-3 focus:ring-cobalt/15';

/* ─── Page ────────────────────────────────────────────────────────────────────── */

export default function ProfilePage() {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (!authLoading && !isAuthenticated) router.push('/login');
  }, [isAuthenticated, authLoading, router]);
  if (!isAuthenticated || !user) return null;
  return <ProfileForm key={user._id} />;
}

function ProfileForm() {
  const { user, profile, skills: initialSkills, reloadProfile } = useAuth();

  const [name, setName] = useState(user?.name || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [github, setGithub] = useState(profile?.github || '');
  const [linkedin, setLinkedin] = useState(profile?.linkedin || '');
  const [portfolio, setPortfolio] = useState(profile?.portfolio || '');
  const [preferredLanguage, setPreferredLanguage] = useState(user?.preferredLanguage || 'English');
  const [experienceLevel, setExperienceLevel] = useState(profile?.experienceLevel || 'Junior');
  const [currentRole, setCurrentRole] = useState(profile?.currentRole || '');

  const [education, setEducation] = useState(profile?.education || []);
  const [experience, setExperience] = useState(profile?.experience || []);
  const [projects, setProjects] = useState(profile?.projects || []);
  const [skills, setSkills] = useState(() => initialSkills.map(s => s.name));
  const [newSkillInput, setNewSkillInput] = useState('');

  const [loading, setLoading] = useState(false);


  const handleAddSkill = (e) => {
    e.preventDefault();
    const clean = newSkillInput.trim();
    if (!clean) return;
    if (skills.includes(clean)) { setNewSkillInput(''); return toast.error('Already added', `"${clean}" is in your stack.`); }
    setSkills([...skills, clean]);
    setNewSkillInput('');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.patch('/auth/profile', {
        name, bio, github, linkedin, portfolio, preferredLanguage, experienceLevel, currentRole,
        education, experience,
        projects: projects.map(p => ({
          ...p, technologies: typeof p.technologies === 'string'
            ? p.technologies.split(',').map(t => t.trim()).filter(Boolean)
            : p.technologies,
        })), skills,
      });
      if (res.data?.status === 'success') {
        toast.success('Profile saved', 'Your changes are live.');
        await reloadProfile();
      }
    } catch (err) {
      toast.error('Save failed', err.response?.data?.message || 'Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="workspace">
      <CommandRail />

      <div className="workspace-body reading page-enter">

        {/* Header */}
        <div className="flex items-start justify-between mb-8 gap-4 flex-wrap">
          <div>
            <p className="text-[12px] font-semibold text-steel tracking-[0.06em] uppercase mb-1.5">
              Account
            </p>
            <h1 className="font-display text-[40px] font-normal text-navy tracking-[-0.02em] leading-[1.1] mb-1.5">
              Your profile
            </h1>
            <p className="text-[14px] text-steel leading-normal">
              Keep your professional context current — the AI uses this to tailor your sessions.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {profile && (
              <div className="text-right">
                <p className="text-[11px] font-bold tracking-[0.08em] uppercase text-steel leading-tight">Completion</p>
                <p className="font-mono text-lg font-semibold text-cobalt leading-tight">{profile.completionPercentage ?? 0}%</p>
              </div>
            )}
            <button
              onClick={handleSave}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-[14px] font-semibold rounded-xl bg-cobalt text-white border border-cobalt cursor-pointer transition-all hover:bg-cobalt-hover disabled:opacity-45 disabled:pointer-events-none"
            >
              {loading ? (
                <>
                  <span className="inline-block w-3.5 h-3.5 border-2 border-white/25 border-t-white rounded-full animate-spin" />
                  Saving…
                </>
              ) : (
                <>
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M2 8L5 11L12 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  Save changes
                </>
              )}
            </button>
          </div>
        </div>

        <form onSubmit={handleSave} className="flex flex-col gap-4">

          {/* ─── Basic info ─────────────────────────────────────────────────── */}
          <SectionCard title="Basic information" icon={<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="5.5" r="3" stroke="currentColor" strokeWidth="1.2"/><path d="M2 14C2 11.24 4.69 9 8 9C11.31 9 14 11.24 14 14" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/></svg>}>
            <FormRow label="Full name">
              <input type="text" value={name} onChange={e => setName(e.target.value)} className={inputClass} placeholder="Your full name" id="profile-name" />
            </FormRow>
            <FormRow label="Current role">
              <input type="text" value={currentRole} onChange={e => setCurrentRole(e.target.value)} className={inputClass} placeholder="e.g. Senior Frontend Engineer" id="profile-role" />
            </FormRow>
            <FormRow label="Bio">
              <textarea value={bio} onChange={e => setBio(e.target.value)} className={`${inputClass} resize-y min-h-[80px] leading-relaxed`} placeholder="A brief professional summary…" rows={3} id="profile-bio" />
            </FormRow>
            <FormRow label="Experience level">
              <select
                value={experienceLevel}
                onChange={e => setExperienceLevel(e.target.value)}
                className={`${inputClass} cursor-pointer appearance-none pr-9`}
                id="profile-exp-level"
                style={{
                  backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath d='M2 4L6 8L10 4' stroke='%236B7A8D' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round' fill='none'/%3E%3C/svg%3E")`,
                  backgroundRepeat: 'no-repeat',
                  backgroundPosition: 'right 0.875rem center',
                }}
              >
                {['Junior', 'Mid-Level', 'Senior', 'Lead', 'Principal'].map(l => <option key={l} value={l} className="bg-white text-navy">{l}</option>)}
              </select>
            </FormRow>
            <FormRow label="Language">
              <select
                value={preferredLanguage}
                onChange={e => setPreferredLanguage(e.target.value)}
                className={`${inputClass} cursor-pointer appearance-none pr-9`}
                id="profile-lang"
                style={{
                  backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath d='M2 4L6 8L10 4' stroke='%236B7A8D' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round' fill='none'/%3E%3C/svg%3E")`,
                  backgroundRepeat: 'no-repeat',
                  backgroundPosition: 'right 0.875rem center',
                }}
              >
                {['English', 'Hindi', 'Spanish', 'French', 'German', 'Portuguese', 'Mandarin'].map(l => <option key={l} value={l} className="bg-white text-navy">{l}</option>)}
              </select>
            </FormRow>
          </SectionCard>

          {/* ─── Links ──────────────────────────────────────────────────────── */}
          <SectionCard title="Links" icon={<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M6 4.5H4.5C3.12 4.5 2 5.62 2 7C2 8.38 3.12 9.5 4.5 9.5H6M10 4.5H11.5C12.88 4.5 14 5.62 14 7C14 8.38 12.88 9.5 11.5 9.5H10M5 7H11" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/></svg>}>
            <FormRow label="GitHub">
              <input type="url" value={github} onChange={e => setGithub(e.target.value)} className={inputClass} placeholder="https://github.com/username" id="profile-github" />
            </FormRow>
            <FormRow label="LinkedIn">
              <input type="url" value={linkedin} onChange={e => setLinkedin(e.target.value)} className={inputClass} placeholder="https://linkedin.com/in/username" id="profile-linkedin" />
            </FormRow>
            <FormRow label="Portfolio">
              <input type="url" value={portfolio} onChange={e => setPortfolio(e.target.value)} className={inputClass} placeholder="https://yoursite.com" id="profile-portfolio" />
            </FormRow>
          </SectionCard>

          {/* ─── Skills ─────────────────────────────────────────────────────── */}
          <SectionCard title="Tech stack" icon={<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><rect x="2" y="2" width="5.5" height="5.5" rx="1.5" stroke="currentColor" strokeWidth="1.2"/><rect x="8.5" y="2" width="5.5" height="5.5" rx="1.5" stroke="currentColor" strokeWidth="1.2"/><rect x="2" y="8.5" width="5.5" height="5.5" rx="1.5" stroke="currentColor" strokeWidth="1.2"/><rect x="8.5" y="8.5" width="5.5" height="5.5" rx="1.5" stroke="currentColor" strokeWidth="1.2"/></svg>}>
            <div className="flex flex-wrap gap-2 mb-3.5">
              {skills.map(s => (
                <div
                  key={s}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-cobalt-light border border-cobalt-pale text-xs font-semibold text-navy"
                >
                  {s}
                  <button
                    type="button"
                    onClick={() => setSkills(skills.filter(x => x !== s))}
                    className="bg-transparent border-none cursor-pointer text-steel text-[11px] flex p-0.5 leading-none transition-colors hover:text-error"
                    aria-label={`Remove ${s}`}
                  >
                    ✕
                  </button>
                </div>
              ))}
              {skills.length === 0 && <p className="text-[14px] text-steel">No skills added yet.</p>}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={newSkillInput}
                onChange={e => setNewSkillInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleAddSkill(e)}
                className={`${inputClass} flex-1`}
                placeholder="Add a skill (e.g. React, Python)"
                id="profile-new-skill"
              />
              <button
                type="button"
                onClick={handleAddSkill}
                className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 text-[12px] font-semibold rounded-lg bg-white text-navy border border-bone-dark cursor-pointer hover:bg-alabaster transition-colors"
              >
                <svg width="13" height="13" viewBox="0 0 13 13" fill="none"><path d="M6.5 1V12M1 6.5H12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
                Add
              </button>
            </div>
          </SectionCard>

          {/* ─── Education ──────────────────────────────────────────────────── */}
          <SectionCard title="Education" icon={<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M8 2L15 6L8 10L1 6L8 2Z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round"/><path d="M3 7.5V11C3 11 5 13 8 13C11 13 13 11 13 11V7.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/></svg>}>
            {education.map((edu, i) => (
              <ArrayCard key={i} onRemove={() => setEducation(education.filter((_, j) => j !== i))}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pr-8">
                  <input value={edu.school} onChange={e => setEducation(education.map((item, j) => j === i ? { ...item, school: e.target.value } : item))} className={inputClass} placeholder="Institution" id={`edu-school-${i}`} />
                  <input value={edu.degree} onChange={e => setEducation(education.map((item, j) => j === i ? { ...item, degree: e.target.value } : item))} className={inputClass} placeholder="Degree / Program" id={`edu-degree-${i}`} />
                  <input value={edu.year} onChange={e => setEducation(education.map((item, j) => j === i ? { ...item, year: e.target.value } : item))} className={`${inputClass} sm:col-span-2`} placeholder="Graduation year" id={`edu-year-${i}`} />
                </div>
              </ArrayCard>
            ))}
            <button
              type="button"
              onClick={() => setEducation([...education, { school: '', degree: '', year: '' }])}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[12px] font-semibold rounded-lg bg-transparent text-steel border border-transparent cursor-pointer hover:bg-surface-3 hover:text-navy transition-colors"
            >
              <svg width="13" height="13" viewBox="0 0 13 13" fill="none"><path d="M6.5 1V12M1 6.5H12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
              Add education
            </button>
          </SectionCard>

          {/* ─── Experience ─────────────────────────────────────────────────── */}
          <SectionCard title="Work experience" icon={<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><rect x="2" y="5" width="12" height="9" rx="1.5" stroke="currentColor" strokeWidth="1.2"/><path d="M5 5V4C5 2.9 5.9 2 7 2H9C10.1 2 11 2.9 11 4V5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/></svg>}>
            {experience.map((exp, i) => (
              <ArrayCard key={i} onRemove={() => setExperience(experience.filter((_, j) => j !== i))}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pr-8">
                  <input value={exp.company} onChange={e => setExperience(experience.map((item, j) => j === i ? { ...item, company: e.target.value } : item))} className={inputClass} placeholder="Company" id={`exp-company-${i}`} />
                  <input value={exp.role} onChange={e => setExperience(experience.map((item, j) => j === i ? { ...item, role: e.target.value } : item))} className={inputClass} placeholder="Role / Title" id={`exp-role-${i}`} />
                  <input value={exp.duration} onChange={e => setExperience(experience.map((item, j) => j === i ? { ...item, duration: e.target.value } : item))} className={`${inputClass} sm:col-span-2`} placeholder="Duration (e.g. 2021 – 2023)" id={`exp-duration-${i}`} />
                  <textarea value={exp.description} onChange={e => setExperience(experience.map((item, j) => j === i ? { ...item, description: e.target.value } : item))} className={`${inputClass} sm:col-span-2 resize-y leading-relaxed`} placeholder="Key responsibilities & impact…" rows={2} id={`exp-desc-${i}`} />
                </div>
              </ArrayCard>
            ))}
            <button
              type="button"
              onClick={() => setExperience([...experience, { company: '', role: '', duration: '', description: '' }])}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[12px] font-semibold rounded-lg bg-transparent text-steel border border-transparent cursor-pointer hover:bg-surface-3 hover:text-navy transition-colors"
            >
              <svg width="13" height="13" viewBox="0 0 13 13" fill="none"><path d="M6.5 1V12M1 6.5H12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
              Add experience
            </button>
          </SectionCard>

          {/* ─── Projects ───────────────────────────────────────────────────── */}
          <SectionCard title="Projects" icon={<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M2 4H8L10 2H14V12H2V4Z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round"/></svg>}>
            {projects.map((p, i) => (
              <ArrayCard key={i} onRemove={() => setProjects(projects.filter((_, j) => j !== i))}>
                <div className="grid gap-2 pr-8">
                  <input value={p.title} onChange={e => setProjects(projects.map((item, j) => j === i ? { ...item, title: e.target.value } : item))} className={inputClass} placeholder="Project name" id={`proj-title-${i}`} />
                  <textarea value={p.description} onChange={e => setProjects(projects.map((item, j) => j === i ? { ...item, description: e.target.value } : item))} className={`${inputClass} resize-y leading-relaxed`} placeholder="What it does, your role, the impact…" rows={2} id={`proj-desc-${i}`} />
                  <input value={Array.isArray(p.technologies) ? p.technologies.join(', ') : p.technologies || ''} onChange={e => setProjects(projects.map((item, j) => j === i ? { ...item, technologies: e.target.value } : item))} className={inputClass} placeholder="Technologies (comma separated)" id={`proj-tech-${i}`} />
                </div>
              </ArrayCard>
            ))}
            <button
              type="button"
              onClick={() => setProjects([...projects, { title: '', description: '', technologies: [] }])}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[12px] font-semibold rounded-lg bg-transparent text-steel border border-transparent cursor-pointer hover:bg-surface-3 hover:text-navy transition-colors"
            >
              <svg width="13" height="13" viewBox="0 0 13 13" fill="none"><path d="M6.5 1V12M1 6.5H12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
              Add project
            </button>
          </SectionCard>

          {/* Save at bottom */}
          <div className="flex justify-end mt-2">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 px-7 py-3.5 text-[15px] font-semibold rounded-2xl bg-cobalt text-white border border-cobalt cursor-pointer transition-all hover:bg-cobalt-hover disabled:opacity-45 disabled:pointer-events-none"
            >
              {loading ? (
                <>
                  <span className="inline-block w-3.5 h-3.5 border-2 border-white/25 border-t-white rounded-full animate-spin" />
                  Saving…
                </>
              ) : (
                <>
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M2 8L5 11L12 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  Save profile
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
