'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ArrowLeft, Pause, Play, AudioLines } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Voiceprint from './Voiceprint';

const rounds = [
  ['AerooTribe', 'How did matching pilots by location and skill reduce project costs?', '128', 86],
  ['Campus Connect', 'How did you keep the shared whiteboard in sync with Socket.IO?', '132', 91],
  ['OJAS’X', 'How did you verify Razorpay payments for event registrations?', '140', 82],
];

export default function PracticePreview() {
  const { isAuthenticated } = useAuth();
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [role, question, pace, score] = rounds[index];
  const change = step => setIndex(i => (i + step + rounds.length) % rounds.length);
  return (
      <section className="intro">
        <div className="intro-inner">
          <div className="intro-copy">
            <p className="intro-label"><AudioLines size={19} /> AI interview practice</p>
            <h1>Find your voice.<br /><em>Own the room.</em></h1>
            <p className="intro-summary">Practice interviews tailored to your role and resume. Get feedback on what you said, how you said it, and where to improve.</p>
            <div className="intro-actions">
              <Link href={isAuthenticated ? '/dashboard/interview-setup' : '/register'} id="hero-cta-start">
                {isAuthenticated ? 'Start a session' : 'Start practicing'} <ArrowRight size={17} />
              </Link>
              <a href="#how-it-works" id="hero-cta-demo">How it works</a>
            </div>
            {!isAuthenticated && <p className="intro-note">5 free credits · No credit card required</p>}
          </div>
          <div className="sample-wrap">
            <article className="sample">
              <header>
                <div><span className="sample-dot" /> Manish Kumar Jha · Demo</div>
                <span>0{index + 1} / 03</span>
              </header>
              <div className="sample-prompt" aria-live="polite">
                <p>{role}</p>
                <h2>{question}</h2>
              </div>
              <div className={playing ? 'sample-wave playing' : 'sample-wave'}>
                <Voiceprint />
              </div>
              <footer>
                <button onClick={() => setPlaying(p => !p)} aria-label={playing ? 'Pause waveform' : 'Play waveform'}>
                  {playing ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" />}
                </button>
                <span>{pace} wpm</span><span className="sample-score">Score {score}/100</span>
                <button aria-label="Previous example" onClick={() => change(-1)}><ArrowLeft size={17} /></button>
                <button aria-label="Next example" onClick={() => change(1)}><ArrowRight size={17} /></button>
              </footer>
            </article>
          </div>
        </div>
      </section>
  );
}
