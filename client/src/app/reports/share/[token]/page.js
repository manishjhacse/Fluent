'use client';

import { Check, TriangleAlert } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';

const dimensions = [
  ['technicalScore', 'Technical'],
  ['communicationScore', 'Communication'],
  ['confidenceScore', 'Confidence'],
  ['problemSolvingScore', 'Problem solving'],
  ['clarityScore', 'Clarity'],
];

function Scorecard({ report }) {
  const date = report.createdAt && new Date(report.createdAt).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata',
  });
  const metadata = [
    ['Experience', report.experienceLevel],
    ['Format', report.interviewType?.replaceAll('_', ' ')],
    ['Difficulty', report.difficulty],
    ['Interview date', date],
  ].filter(([, value]) => value);

  const feedback = [
    { title: 'Strengths', notes: report.strengths, icon: Check, color: 'text-emerald-700' },
    { title: 'Areas to improve', notes: report.improvements, icon: TriangleAlert, color: 'text-amber-700' },
  ].filter(group => group.notes?.length);
  const signalStyle = report.overallScore >= 70 ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
    : report.overallScore >= 55 ? 'border-amber-200 bg-amber-50 text-amber-900'
    : 'border-slate-200 bg-slate-50 text-slate-700';

  return (
    <>
      <header className="overflow-hidden rounded-3xl border border-bone bg-white shadow-sm">
        <div className="relative flex flex-wrap items-center justify-between gap-7 p-7 sm:p-10 text-white bg-[radial-gradient(ellipse_at_top_right,#264ba5,#142954_48%,#101e38)]">
          <div className="min-w-0 flex-1 basis-56">
            {report.role && <p className="text-sm font-medium text-blue-200 mb-3 [overflow-wrap:anywhere]">{report.role}</p>}
            <h1 className="text-3xl sm:text-[42px] leading-tight font-semibold tracking-tight [overflow-wrap:anywhere]">
              {report.candidateName || 'Interview results'}
            </h1>
            <p className="mt-2 text-sm capitalize text-blue-100">{metadata.map(([, value]) => value).join(' · ')}</p>
            <div className="mt-4 flex flex-wrap gap-2 text-sm text-blue-50">
              {report.grade && <span className="rounded-full bg-white/10 px-3 py-1">Grade {report.grade}</span>}
              {report.totalQuestions > 0 && <span className="rounded-full bg-white/10 px-3 py-1">
                {report.answeredQuestions}/{report.totalQuestions} answered
              </span>}
            </div>
          </div>
          {Number.isFinite(report.overallScore) && (
            <div className="relative grid place-items-center size-32 sm:size-36 shrink-0">
              <svg viewBox="0 0 120 120" aria-hidden="true" className="absolute inset-0 size-full -rotate-90 fill-none">
                <circle cx="60" cy="60" r="54" stroke="#ffffff25" strokeWidth="6"/>
                <circle cx="60" cy="60" r="54" stroke="#91dcff" strokeWidth="6" pathLength="100"
                  strokeLinecap="round" strokeDasharray={report.overallScore + ' 100'}/>
              </svg>
              <div className="text-center">
                <p className="text-3xl font-semibold tabular-nums tracking-tight">{report.overallScore}%</p>
                <p className="text-xs text-blue-100 mt-1">Overall score</p>
              </div>
            </div>
          )}
        </div>
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6 px-6 py-7 sm:px-9">
          <div className="min-w-0 flex-1">
            {report.performanceLevel && <h2 className="text-2xl font-semibold tracking-tight">{report.performanceLevel}</h2>}
            {report.summary && <p className="mt-3 text-[15px] leading-7 text-steel whitespace-pre-line [overflow-wrap:anywhere]">{report.summary}</p>}
          </div>
          {report.hireability && (
            <div className={`border rounded-2xl text-center px-6 py-5 w-full sm:w-auto sm:min-w-44 ${signalStyle}`}>
              <p className="text-xs font-semibold tracking-wider uppercase">Hiring signal</p>
              <p className="text-lg font-semibold mt-1">{report.hireability}</p>
            </div>
          )}
        </div>

        <dl className="mx-6 sm:mx-9 py-6 border-t border-bone grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-5">
          {dimensions.map(([key, name]) => {
            const score = report[key];
            const color = score >= 80 ? 'text-emerald-700' : score >= 60 ? 'text-cobalt' : 'text-amber-700';
            return (
              <div key={key} className="flex flex-col text-center">
                <dt className="text-sm text-steel font-medium">{name}</dt>
                <dd className={`order-first text-2xl font-semibold tabular-nums mb-1 ${color}`}>
                  {Number.isFinite(score) ? score : '—'}
                </dd>
                <dd aria-hidden="true" className="mt-3 rounded-full bg-surface-3 h-1 overflow-hidden">
                  <div className={`h-full rounded-full bg-current ${color}`} style={{ width: (score ?? 0) + '%' }}/>
                </dd>
              </div>
            );
          })}
        </dl>
      </header>

      <div className={`grid gap-5 mt-6 ${feedback.length === 2 ? 'md:grid-cols-2' : ''}`}>
        {feedback.map(({ title, notes, icon: Icon, color }) => (
          <section key={title} className="min-w-0 bg-white border border-bone rounded-3xl p-6 sm:p-8 shadow-sm">
            <h2 className="flex gap-3 items-center text-xl font-semibold tracking-tight">
              <span className={`size-2 rounded-full bg-current ${color}`}/>{title}
            </h2>
            <ul className="mt-5 space-y-4">
              {notes.map(note => (
                <li key={note} className="flex items-start gap-3 text-[15px] text-steel leading-relaxed">
                  <Icon aria-hidden="true" size={17} className={`shrink-0 mt-1 ${color}`}/>
                  <span className="min-w-0 [overflow-wrap:anywhere]">{note}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}

export default function PublicReport() {
  const { token } = useParams();
  const [result, setResult] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const base = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
        const response = await fetch(`${base}/interviews/share/${encodeURIComponent(token)}`, {
          signal: controller.signal, cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer',
        });
        if (response.status === 404) return setResult({ token, missing: true });
        if (!response.ok) throw new Error();
        const { data } = await response.json();
        setResult({ token, report: data.report });
      } catch {
        if (!controller.signal.aborted) setResult({ token, failed: true });
      }
    }
    void load();
    return () => controller.abort();
  }, [token]);

  return (
    <div className="min-h-screen bg-linen text-navy">
      <main className="max-w-5xl mx-auto px-5 sm:px-10 py-8 sm:py-12">
        <Link href="/" className="inline-block mb-6">
          <Image src="/logo.png" width={112} height={34} alt="Fluent" priority/>
        </Link>
        {result?.token !== token ? <p role="status">Loading scores…</p>
          : result?.report ? <Scorecard report={result.report}/>
          : <div role="alert">
              <h1 className="text-2xl font-semibold">{result?.missing ? 'Report not found' : 'Couldn’t load the report'}</h1>
              {result?.missing ? <p className="mt-2 text-steel">Ask the sender for a new link.</p>
                : <button className="mt-4 text-cobalt underline" onClick={() => window.location.reload()}>Try again</button>}
            </div>}
      </main>
    </div>
  );
}
