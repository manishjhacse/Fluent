'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Navbar from '../components/Navbar.js';
import Footer from '../components/Footer.js';
import { useAuth } from '../context/AuthContext.js';
import PracticePreview from '../components/PracticePreview';
import CreditRates from '../components/CreditRates';
import gsap from 'gsap';
import { Mic, Code2, BarChart3 } from 'lucide-react';

function PressureSimulator() {
  const [pressureActive, setPressureActive] = useState(false);
  const needleRef = useRef(null);

  useEffect(() => {
    if (needleRef.current) {
      gsap.to(needleRef.current, {
        rotation: pressureActive ? 65 : -70,
        duration: 0.8,
        ease: 'back.out(1.7)',
        transformOrigin: '50% 90%',
      });
    }
  }, [pressureActive]);

  return (
    <div className="py-24 px-6 md:px-8 max-w-[1140px] mx-auto">
      <div className="text-center mb-14">
        <span className="inline-flex items-center px-2.5 py-0.5 text-[12px] font-semibold rounded-full bg-cobalt-light text-cobalt border border-cobalt-pale mb-3.5">
          Stress Dynamics
        </span>
        <h2 className="font-display text-[56px] font-normal leading-[1.08] tracking-[-0.02em] text-navy">
          Pressure changes everything.
        </h2>
        <p className="text-[15px] leading-[1.7] text-navy-60 max-w-[560px] mx-auto mt-3">
          Switch between the examples to see how time pressure can change your pace and pauses.
        </p>
      </div>

      <div className="bg-white rounded-3xl p-6 md:p-10 border border-bone shadow-lg">
        <div className="flex justify-center gap-4 mb-10 flex-wrap">
          <button
            type="button"
            onClick={() => setPressureActive(false)}
            className={`px-5 py-2.5 text-[14px] font-semibold rounded-xl border cursor-pointer transition-all ${
              !pressureActive
                ? 'bg-cobalt text-white border-cobalt shadow-sm'
                : 'bg-white text-navy border-bone-dark hover:bg-alabaster'
            }`}
          >
            Reading notes
          </button>
          <button
            type="button"
            onClick={() => setPressureActive(true)}
            className={`px-5 py-2.5 text-[14px] font-semibold rounded-xl border cursor-pointer transition-all ${
              pressureActive
                ? 'bg-error text-white border-error shadow-sm'
                : 'bg-white text-navy border-bone-dark hover:bg-alabaster'
            }`}
          >
            Timed practice
          </button>
        </div>

        {/* Gauge & Metrics Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_2fr] gap-8 items-center">
          {/* Pressure Gauge */}
          <div className="text-center bg-linen rounded-2xl p-7 border border-bone flex flex-col items-center">
            <svg width="200" height="130" viewBox="0 0 200 130" fill="none">
              <path d="M 20 110 A 80 80 0 0 1 180 110" stroke="var(--mist)" strokeWidth="14" strokeLinecap="round" />
              <path
                d="M 20 110 A 80 80 0 0 1 180 110"
                stroke={pressureActive ? 'var(--error)' : 'var(--cobalt)'}
                strokeWidth="14"
                strokeLinecap="round"
                strokeDasharray="260"
                strokeDashoffset={pressureActive ? '50' : '180'}
                className="transition-all duration-700 ease-out"
              />
              <g ref={needleRef} style={{ transform: 'rotate(-70deg)', transformOrigin: '100px 110px' }}>
                <polygon points="96,110 104,110 100,25" fill="var(--navy)" />
                <circle cx="100" cy="110" r="7" fill="var(--cobalt)" />
              </g>
            </svg>
            <p className="font-mono text-xs text-steel uppercase mt-2">
              Stress Level:{' '}
              <strong className={pressureActive ? 'text-error' : 'text-cobalt'}>
                {pressureActive ? '80% Peak' : '25% Low'}
              </strong>
            </p>
          </div>

          {/* Metrics Column */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-5 rounded-xl bg-linen border border-bone">
              <p className="text-[12px] font-mono text-steel uppercase">Cadence</p>
              <p className={`font-display text-[32px] my-1 ${pressureActive ? 'text-error' : 'text-navy'}`}>
                {pressureActive ? '185 wpm' : '130 wpm'}
              </p>
              <p className="text-[12px] text-navy-60">
                {pressureActive ? '⚠️ Rushing cadence' : '✓ Steady pace'}
              </p>
            </div>

            <div className="p-5 rounded-xl bg-linen border border-bone">
              <p className="text-[12px] font-mono text-steel uppercase">Pause Rate</p>
              <p className={`font-display text-[32px] my-1 ${pressureActive ? 'text-warning' : 'text-navy'}`}>
                {pressureActive ? '4.8 sec' : '1.2 sec'}
              </p>
              <p className="text-[12px] text-navy-60">
                {pressureActive ? '⚠️ Silent hesitation' : '✓ Transition pauses'}
              </p>
            </div>

            <div className="p-5 rounded-xl bg-linen border border-bone">
              <p className="text-[12px] font-mono text-steel uppercase">Filler Words</p>
              <p className={`font-display text-[32px] my-1 ${pressureActive ? 'text-error' : 'text-navy'}`}>
                {pressureActive ? '8 / min' : '0.4 / min'}
              </p>
              <p className="text-[12px] text-navy-60">
                {pressureActive ? '⚠️ "um", "like"' : '✓ Executive delivery'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const SAMPLE_RESUMES = [
  {
    name: 'AerooTribe', role: 'Full Stack Developer at Aero2Astro',
    skills: ['Next.js', 'React', 'Node.js', 'MongoDB', 'Azure VMs', 'AWS S3'],
    audit: 'Matching nearby drone professionals to projects cut costs by about 30%. How did you verify a pilot’s eligibility and location?',
  },
  {
    name: 'Campus Connect', role: 'Full Stack Developer',
    skills: ['React', 'Express', 'MongoDB', 'Tailwind CSS', 'Socket.IO'],
    audit: 'More than 150 students used Campus Connect. How did you handle simultaneous edits in the shared code editor?',
  },
  {
    name: 'OJAS’X', role: 'Full Stack Developer',
    skills: ['React', 'Node.js', 'Express', 'MongoDB', 'Razorpay', 'Redux'],
    audit: 'Your event platform processed over 100 payments. How would you prevent a duplicate notification from registering someone twice?',
  },
];

function InteractiveResumeDropzone() {
  const { isAuthenticated } = useAuth();
  const [activeIdx, setActiveIdx] = useState(0);
  const [isScanning, setIsScanning] = useState(false);
  const resume = SAMPLE_RESUMES[activeIdx];

  const handleScanToggle = (idx) => {
    setActiveIdx(idx);
    setIsScanning(true);
    setTimeout(() => setIsScanning(false), 600);
  };

  return (
    <div className="py-24 px-6 md:px-8 max-w-[1140px] mx-auto">
      <div className="text-center mb-12">
        <span className="inline-flex items-center px-2.5 py-0.5 text-[12px] font-semibold rounded-full bg-cobalt-light text-cobalt border border-cobalt-pale mb-3">
          Resume Intelligence
        </span>
        <h2 className="font-display text-[56px] font-normal leading-[1.08] tracking-[-0.02em] text-navy">
          Start with your experience.
        </h2>
        <p className="text-[15px] leading-[1.7] text-navy-60 max-w-[520px] mx-auto mt-2">
          Explore projects from Manish Kumar Jha’s resume and the interview questions they inspire.
        </p>
      </div>

      <div className="px-6 py-10 md:px-10 md:py-12 bg-white rounded-3xl border border-bone shadow-lg">
        <div className="flex justify-center gap-3 mb-8 flex-wrap">
          {SAMPLE_RESUMES.map((r, i) => (
            <button
              key={r.name}
              type="button"
              onClick={() => handleScanToggle(i)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg border cursor-pointer transition-all ${
                activeIdx === i
                  ? 'bg-cobalt text-white border-cobalt shadow-sm'
                  : 'bg-white text-navy border-bone-dark hover:bg-alabaster'
              }`}
            >
              {r.name}
            </button>
          ))}
        </div>

        <div className="bg-surface-3 rounded-3xl p-6 md:p-8 border border-bone-dark relative overflow-hidden">
          {isScanning && (
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-cobalt to-success animate-[shimmer_0.6s_infinite_linear]" />
          )}

          <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-8 items-center">
            <div>
              <div className="flex items-center gap-3 mb-3 flex-wrap">
                <span className="min-w-0 max-w-full break-all font-semibold text-navy text-[14px]">{resume.name}</span>
                <span className="inline-flex items-center px-2.5 py-0.5 text-[12px] font-semibold rounded-full bg-success-light text-success border border-success-pale">
                  Manish_Resume.pdf
                </span>
              </div>

              <p className="text-[12px] text-steel mb-4">
                Experience <strong className="text-navy">{resume.role}</strong>
              </p>

              <p className="text-[12px] font-bold text-steel tracking-[0.06em] uppercase mb-2">
                Skills found
              </p>
              <div className="flex flex-wrap gap-1.5 mb-5">
                {resume.skills.map((s) => (
                  <span
                    key={s}
                    className="inline-flex items-center px-2.5 py-0.5 text-[12px] font-semibold rounded-full bg-cobalt-light text-cobalt border border-cobalt-pale"
                  >
                    {s}
                  </span>
                ))}
              </div>

              <p className="text-[12px] text-navy-60 leading-relaxed">
                <strong>Practice question</strong> {resume.audit}
              </p>
            </div>

            <div className="bg-white rounded-2xl p-6 text-center border border-bone">
              <p className="text-[12px] font-semibold text-navy mb-2">
                Ready to parse your own?
              </p>
              <p className="text-[12px] text-steel mb-5">
                Parse your PDF or DOCX for 1 credit.
              </p>
              <Link
                href={isAuthenticated ? '/dashboard/resume' : '/register'}
                className="w-full inline-flex items-center justify-center px-3.5 py-2 text-[12px] font-semibold rounded-lg bg-cobalt text-white border border-cobalt no-underline hover:bg-cobalt-hover transition-colors"
              >
                Upload Your Resume →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── 5. Interactive Guidance Memory Flip Cards ─────────────────────────── */

function GuidanceFlipCards() {
  const [flipped, setFlipped] = useState([false, false, false]);

  const toggleCard = (idx) => {
    const next = [...flipped];
    next[idx] = !next[idx];
    setFlipped(next);
  };

  const cardsData = [
    {
      num: '01',
      title: 'Speak Clearly & Steadily',
      desc: 'Pause for 1–2 seconds before answering. Structured pauses signal executive composure rather than uncertainty.',
    },
    {
      num: '02',
      title: 'Structure via STAR',
      desc: 'Outline Situation, Task, Action, and Result clearly. Avoid lengthy background detours.',
    },
    {
      num: '03',
      title: 'Quantify Impact',
      desc: 'Always back technical solutions with metrics — QPS improvements, memory reductions, or velocity gains.',
    },
  ];

  return (
    <div className="py-24 px-6 md:px-8 max-w-[1140px] mx-auto">
      <div className="text-center mb-14">
        <span className="inline-flex items-center px-2.5 py-0.5 text-[12px] font-semibold rounded-full bg-cobalt-light text-cobalt border border-cobalt-pale mb-3">
          Executive Guidance
        </span>
        <h2 className="font-display text-[56px] font-normal leading-[1.08] tracking-[-0.02em] text-navy">
          Delivery techniques that land offers.
        </h2>
        <p className="text-[15px] leading-[1.7] text-navy-60 max-w-[500px] mx-auto mt-2">
          Click any memory card below to reveal candidate response strategy.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {cardsData.map((card, idx) => (
          <div
            key={card.num}
            tabIndex={0}
            role="button"
            aria-pressed={flipped[idx]}
            onKeyDown={event => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                toggleCard(idx);
              }
            }}
            onClick={() => toggleCard(idx)}
            className="cursor-pointer h-[270px]"
            style={{ perspective: '1000px' }}
          >
            <div
              className="relative w-full h-full transition-transform duration-600"
              style={{
                transitionTimingFunction: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
                transformStyle: 'preserve-3d',
                transform: flipped[idx] ? 'rotateY(180deg)' : 'rotateY(0deg)',
              }}
            >
              {/* Front Side */}
              <div
                className="absolute inset-0 rounded-3xl p-8 bg-white border border-bone shadow-md flex flex-col justify-center items-center text-center"
                style={{ backfaceVisibility: 'hidden' }}
              >
                <span className="inline-flex items-center px-2.5 py-0.5 text-[12px] font-semibold rounded-full bg-cobalt-light text-cobalt border border-cobalt-pale mb-3">
                  Tip {card.num}
                </span>
                <h3 className="text-[17px] font-bold text-navy m-0">
                  {card.title}
                </h3>
                <p className="text-[12px] text-steel mt-4 font-mono">
                  (Click to flip card)
                </p>
              </div>

              {/* Back Side */}
              <div
                className="absolute inset-0 rounded-3xl p-8 bg-navy text-white flex flex-col justify-center items-center text-center shadow-xl"
                style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
              >
                <p className="text-[14px] leading-[1.7] text-white/90">
                  {card.desc}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─── 6. Performance Mirror & Skill Galaxy ───────────────────────────────── */

function PerformanceMirror() {
  const starsRef = useRef([]);

  useEffect(() => {
    if (starsRef.current.length) {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const tween = gsap.fromTo(starsRef.current,
        { scale: 0.5, opacity: 0.3 },
        { scale: 1.2, opacity: 1, duration: 1.2, stagger: 0.15, repeat: -1, yoyo: true, ease: 'sine.inOut' }
      );
      return () => tween.kill();
    }
  }, []);

  return (
    <div className="bg-white py-24 px-6 md:px-8 border-y border-bone">
      <div className="max-w-[1140px] mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
        {/* Left Column */}
        <div>
          <span className="inline-flex items-center px-2.5 py-0.5 text-[12px] font-semibold rounded-full bg-cobalt-light text-cobalt border border-cobalt-pale mb-3">
            Sample feedback
          </span>
          <h2 className="font-display text-[56px] font-normal leading-[1.08] tracking-[-0.02em] text-navy mb-5">
            Feedback you can use
          </h2>

          <div className="bg-linen rounded-3xl p-6 border border-bone mb-4">
            <p className="text-success font-bold mb-1 text-[14px]">✓ Clear project impact</p>
            <p className="text-[12px] text-steel m-0 leading-relaxed">
              You linked the location filter in AerooTribe to lower travel costs for drone pilots.
            </p>
          </div>

          <div className="bg-linen rounded-3xl p-6 border border-bone">
            <p className="text-warning font-bold mb-1 text-[14px]">Area for Growth</p>
            <p className="text-[12px] text-steel m-0 leading-relaxed">
              Explain how you measured the 30% cost reduction and what you compared it with.
            </p>
          </div>
        </div>

        {/* Right Column — Skill Galaxy Scoreboard */}
        <div className="text-center relative py-8">
          {[
            'top-[5%] left-[15%]',
            'top-[10%] right-[20%]',
            'bottom-[15%] left-[10%]',
            'bottom-[10%] right-[15%]',
          ].map((posClass, i) => (
            <span
              key={i}
              ref={(el) => (starsRef.current[i] = el)}
              className={`absolute ${posClass} text-2xl text-cobalt`}
            >
              ★
            </span>
          ))}

          <div className="inline-block bg-[#0B131D] rounded-3xl px-12 sm:px-16 py-12 text-white shadow-[0_32px_80px_rgba(15,25,35,0.3)] border border-white/10">
            <p className="text-[12px] text-cobalt-pale font-mono tracking-[0.08em] uppercase mb-2">
              Communication Score
            </p>
            <p className="font-display text-[64px] text-[#6EE7B7] leading-none m-0">
              8.5/10
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── 7. Candidate Growth Journey & Confidence Staircase ────────────────── */

function CandidateJourneyTimeline() {
  return (
    <div className="pt-24 pb-32 px-6 md:px-8 max-w-[1140px] mx-auto">
      <div className="text-center mb-16">
        <span className="inline-flex items-center px-2.5 py-0.5 text-[12px] font-semibold rounded-full bg-cobalt-light text-cobalt border border-cobalt-pale mb-3">
          Candidate Progression
        </span>
        <h2 className="font-display text-[56px] font-normal leading-[1.08] tracking-[-0.02em] text-navy">
          Watch yourself improve.
        </h2>
        <p className="text-[15px] leading-[1.7] text-navy-60 max-w-[520px] mx-auto mt-2">
          Here&apos;s one way to use a scorecard to plan your next practice round.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          {
            step: '01', tag: 'Practice', title: 'Record a baseline', stat: 'First round',
            desc: 'Explain a project out loud. Include the problem, your decision and the result.',
          },
          {
            step: '02', tag: 'Review', title: 'Find a missing detail', stat: 'Scorecard',
            desc: 'Read your answer alongside the feedback. Did you explain why you chose that approach?',
          },
          {
            step: '03', tag: 'Refine', title: 'Try a second answer', stat: 'Next round',
            desc: 'Practice the same role again. Describe an alternative you considered and the trade-off you made.',
          },
          {
            step: '04', tag: 'Compare', title: 'Check your progress', stat: 'Interview history',
            desc: 'Compare both reports. Choose one skill to improve before the next session.',
          },
        ].map((item) => (
          <div
            key={item.step}
            className="bg-white rounded-3xl px-6 py-8 border border-bone shadow-md relative"
          >
            <span className="inline-flex items-center px-2.5 py-0.5 text-[11px] font-semibold rounded-full bg-cobalt-light text-cobalt border border-cobalt-pale mb-3">
              {item.tag}
            </span>
            <p className="font-display text-[32px] text-navy leading-none mb-2">
              {item.step}
            </p>
            <h3 className="text-[14px] font-semibold text-navy mb-1">
              {item.title}
            </h3>
            <p className="font-mono text-xs text-cobalt font-semibold mb-3">
              {item.stat}
            </p>
            <p className="text-[12px] text-steel leading-relaxed">
              {item.desc}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─── Static Data ────────────────────────────────────────────────────────── */

const demos = [
  ['Under pressure', PressureSimulator],
  ['Resume review', InteractiveResumeDropzone],
  ['Answer tips', GuidanceFlipCards],
  ['Feedback', PerformanceMirror],
  ['Progress', CandidateJourneyTimeline],
];

const FAQS = [
  {
    q: 'How is Fluent different from watching tutorials or reading answers?',
    a: 'Fluent asks follow-up questions based on your answers. You can review your responses alongside suggested improvements after each session.',
  },
  {
    q: 'What interview formats can I practice?',
    a: 'You can practice conceptual & STAR behavioral rounds, live coding sessions in multiple languages (JS, Python, Java, Go, Rust), and multi-region system design architecture problems.',
  },
  {
    q: 'How does resume intelligence work?',
    a: 'Upload your PDF or DOCX resume. Fluent parses your work history, tech stack, and key project accomplishments to craft custom interview questions directly tailored to your actual resume experience.',
  },
  {
    q: 'Are my audio recordings or transcripts kept private?',
    a: 'Speech recognition uses your browser. Your answers and speech metrics are sent for evaluation. You can share your results using a public report link.',
  },
];

/* ─── Main Landing Page ──────────────────────────────────────────────────── */

export default function Landing() {
  const { isAuthenticated } = useAuth();
  const [activeDemo, setActiveDemo] = useState(0);
  const Demo = demos[activeDemo][1];

  return (
    <div className="landing">
      <Navbar />
      <PracticePreview />
      <section id="how-it-works" className="process">
        <div>
          {[
            [Mic, 'Practice out loud', 'Pick a role and answer questions by voice or text.'],
            [Code2, 'Work through code', 'Submit your solution and review feedback in your interview report.'],
            [BarChart3, 'Review your answers', 'See your scorecard and choose what to practice next.'],
          ].map(([Icon, title, description]) => (
            <div key={title}>
              <Icon size={24} strokeWidth={1.6} />
              <h2>{title}</h2>
              <p>{description}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="examples" aria-label="Practice examples">
        <div className="example-tabs">
          {demos.map(([label], i) => (
            <button type="button" aria-pressed={activeDemo === i} key={label} onClick={() => setActiveDemo(i)}>
              {label}
            </button>
          ))}
        </div>
        <Demo />
      </section>

      <section id="pricing" className="bg-white py-20 px-6 border-y border-bone">
        <div className="max-w-[1050px] mx-auto grid md:grid-cols-2 items-center gap-10">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-cobalt">Personal project</p>
            <h2 className="font-display text-6xl text-navy my-4">5 free credits</h2>
            <p className="text-steel leading-relaxed">Get 5 free credits when you verify your account. That covers a resume review and two easy or medium interviews. Try one simulated Razorpay checkout for 5 more credits. No real payments.</p>
            <Link href={isAuthenticated ? '/dashboard/billing' : '/register'} className="inline-flex mt-6 bg-cobalt text-white font-semibold px-6 py-3 rounded-xl">{isAuthenticated ? 'View demo credits' : 'Get 5 free credits'} →</Link>
          </div>
          <div className="rounded-3xl bg-linen border border-bone p-7">
            <h3 className="font-semibold text-lg text-navy">What each activity costs</h3>
            <CreditRates/>
            <p className="text-sm mt-3 text-steel">Credits never expire. No subscriptions or automatic renewals.</p>
          </div>
        </div>
      </section>

      {/* ── CONVERSATIONAL FAQ ────────────────────────────────────────────── */}
      <section id="faq" className="py-20 px-6 md:px-8 bg-linen">
        <div className="max-w-[1140px] mx-auto grid grid-cols-1 lg:grid-cols-[1fr_2fr] gap-16">
          <div>
            <p className="text-[12px] font-semibold tracking-[0.08em] uppercase text-steel mb-4">FAQ</p>
            <h2 className="font-display text-[30px] font-normal text-navy leading-tight">
              Before you start
            </h2>
          </div>
          <div>
            {FAQS.map((item, i) => (
              <div key={i} className="border-b border-bone">
                <div className="py-5">
                  <p className="text-[14px] font-semibold text-navy mb-2">
                    {item.q}
                  </p>
                  <p className="text-[14px] text-steel leading-[1.75]">
                    {item.a}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CLOSING EMOTIONAL FOOTER SCENE ────────────────────────────────── */}
      <section className="bg-navy py-20 px-6 md:px-8 text-center">
        <div className="max-w-[650px] mx-auto">
          <p className="font-mono text-[12px] text-white/70 tracking-[0.1em] uppercase mb-6">
            Ready when you are
          </p>
          <h2 className="font-display text-[clamp(2.5rem,4.5vw,4rem)] font-normal text-white leading-[1.08] tracking-[-0.015em] mb-7">
            Your next interview shouldn&apos;t be your first real practice.
          </h2>
          <p className="text-[15px] text-white/75 mb-10 leading-[1.7]">
            Choose your role, practice a round and review your feedback.
          </p>
          <Link
            href={isAuthenticated ? '/dashboard/interview-setup' : '/register'}
            id="footer-cta"
            className="inline-flex items-center justify-center gap-2 px-8 py-4 text-[17px] font-semibold rounded-2xl bg-white text-navy border border-white no-underline hover:bg-alabaster transition-colors shadow-sm"
          >
            Run a practice round →
          </Link>
        </div>
      </section>

      <Footer />
    </div>
  );
}
