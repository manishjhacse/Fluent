'use client';

import { scheduleLoad } from '@/services/scheduleLoad';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAuth } from '../../../context/AuthContext.js';
import api from '../../../services/api.js';
import toast from '../../../components/Toaster.js';
import Editor, { loader } from '@monaco-editor/react';
import { AudioLines, Video, VideoOff, Mic, MicOff, PhoneOff, Pause, Play, Volume2, Square, Captions, ArrowRight, Clock3, UserRound, Keyboard } from 'lucide-react';
import { useCamera, useQuestionVoice } from './callMedia';

/* ─── Helpers ────────────────────────────────────────────────────────────── */

const fmtTime = (s) => `${Math.floor(s / 60).toString().padStart(2, '0')}:${(s % 60).toString().padStart(2, '0')}`;


function QuestionText({ text = '' }) {
  return text.split(/(`[^`\n]+`)/g).map((part, index) =>
    index % 2 ? <code key={index}>{part.slice(1, -1)}</code> : part
  );
}

let editorReady;
function loadEditor() {
  if (!editorReady) {
    editorReady = new Promise((resolve, reject) => {
      const vs = 'https://cdn.jsdelivr.net/npm/monaco-editor@0.55.1/min/vs';
      const script = document.createElement('script');
      script.src = vs + '/loader.js';
      script.onerror = reject;
      script.onload = () => {
        try {
          window.require.config({ paths: { vs } });
          window.require(['vs/editor/editor.main'], loaded => {
            loader.config({ monaco: loaded.m || loaded });
            resolve();
          }, reject);
        } catch (error) {
          reject(error);
        }
      };
      document.head.appendChild(script);
    });
  }
  return editorReady;
}

export default function InterviewArena() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const router = useRouter();
  const params = useParams();
  const interviewId = params.id;

  const [interview, setInterview] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);

  const [textAnswer, setTextAnswer] = useState('');
  const [plainEditor, setPlainEditor] = useState(false);
  const [codeAnswer, setCodeAnswer] = useState('');
  const [codeLanguage, setCodeLanguage] = useState('javascript');
  const [runningCode, setRunningCode] = useState(false);
  const [runResults, setRunResults] = useState(null);
  const [answerMode, setAnswerMode] = useState('text'); // 'text' | 'voice' | 'code'

  const [monacoStatus, setMonacoStatus] = useState('idle');
  useEffect(() => {
    if (answerMode !== 'code' || plainEditor || monacoStatus !== 'idle') return;
    let active = true;
    loadEditor().then(
      () => { if (active) setMonacoStatus('ready'); },
      () => {
        if (!active) return;
        setMonacoStatus('offline');
      }
    );
    return () => { active = false; };
  }, [answerMode, plainEditor, monacoStatus]);

  const [timeLeft, setTimeLeft] = useState(null);
  const [clockBusy, setClockBusy] = useState(false);
  const [totalQuestions, setTotalQuestions] = useState(0);
  const deadline = useRef(null);
  const clockRequest = useRef(0);
  const expired = useRef(false);
  const [totalTime, setTotalTime] = useState(1800);
  const [isPaused, setIsPaused] = useState(false);
  const [joined, setJoined] = useState(false);
  const [captions, setCaptions] = useState(true);
  const [interim, setInterim] = useState('');
  const [micBusy, setMicBusy] = useState(false);
  const [micError, setMicError] = useState('');
  const [speechLocale, setSpeechLocale] = useState('en-IN');
  const { attach, ...camera } = useCamera();
  const closeCamera = camera.close;
  const runVersion = useRef(0);

  const [answersLog, setAnswersLog] = useState({});
  const [submittingAnswer, setSubmittingAnswer] = useState(false);
  const [skippingQuestion, setSkippingQuestion] = useState(false);
  const [completingInterview, setCompletingInterview] = useState(false);

  const [isRecording, setIsRecording] = useState(false);
  const [speechConfidence, setSpeechConfidence] = useState(null);
  const [pausesCount, setPausesCount] = useState(0);
  const [speechDuration, setSpeechDuration] = useState(0);
  const [wasVoiceAnswer, setWasVoiceAnswer] = useState(false);

  const recognitionRef = useRef(null);
  const silenceTimerRef = useRef(null);
  const durationTimerRef = useRef(null);
  const lastSpeechTimeRef = useRef(null);
  const confidenceSumRef = useRef(0);
  const confidenceCountRef = useRef(0);

  // ── Speech recognition ─────────────────────────────────────────────────
  const startSpeechRecording = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (recognitionRef.current) return;
    if (!SR) { setMicError('Speech recognition unavailable. Type below or try Chrome or Edge.'); return; }
    voice.cancel();
    setMicError('');
    setMicBusy(true);
    const prefix = textAnswer.trim();
    let draft = prefix;

    const recognition = new SR();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = speechLocale;

    recognition.onstart = () => {
      if (recognitionRef.current !== recognition) return;
      setMicBusy(false);
      setIsRecording(true); lastSpeechTimeRef.current = null;
      durationTimerRef.current = setInterval(() => setSpeechDuration((p) => p + 1), 1000);
      silenceTimerRef.current = setInterval(() => {
        if (lastSpeechTimeRef.current && Date.now() - lastSpeechTimeRef.current >= 1500) {
          setPausesCount((p) => p + 1); lastSpeechTimeRef.current = null;
        }
      }, 200);
    };

    recognition.onresult = (event) => {
      if (recognitionRef.current !== recognition) return;
      lastSpeechTimeRef.current = Date.now();
      let final = '';
      let partial = "";
      for (let i = 0; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          final += ' ' + event.results[i][0].transcript.trim();
          if (i < event.resultIndex) continue;
          const conf = event.results[i][0].confidence;
          if (conf > 0) {
            confidenceSumRef.current += conf; confidenceCountRef.current += 1;
            setSpeechConfidence(Math.round((confidenceSumRef.current / confidenceCountRef.current) * 100));
          }
        } else partial += ' ' + event.results[i][0].transcript.trim();
      }
      const confirmed = (prefix + final).trim();
      draft = (confirmed + partial).trim();
      setTextAnswer(confirmed);
      setInterim(partial);
      if (final || partial) setWasVoiceAnswer(true);
    };

    recognition.onend = () => {
      if (recognitionRef.current !== recognition) return;
      recognitionRef.current = null;
      cleanupSpeech();
      setTextAnswer(draft);
      setInterim('');
      setMicBusy(false);
      setIsRecording(false);
    };
    recognition.onerror = e => {
      if (recognitionRef.current !== recognition) return;
      setMicError(e.error === 'language-not-supported' ? 'This browser does not support that English variant. Choose another or type below.'
        : e.error === 'no-speech' ? 'No speech detected. Try again or type below.'
        : 'Microphone or transcription unavailable. Check permissions and connection, or type below.');
      recognition.onend();
    };
    recognitionRef.current = recognition;
    try { recognition.start(); } catch { recognition.onerror({ error: 'start' }); }
  };

  const stopSpeech = () => {
    const mic = recognitionRef.current;
    if (!mic) return;
    setMicBusy(true);
    try { mic.stop(); } catch { mic.onend(); }
    // Keep the latest interim words if the browser never sends a final result.
    setTimeout(() => { if (recognitionRef.current === mic) mic.onend(); }, 1800);
  };
  const cleanupSpeech = () => {
    if (durationTimerRef.current) { clearInterval(durationTimerRef.current); durationTimerRef.current = null; }
    if (silenceTimerRef.current) { clearInterval(silenceTimerRef.current); silenceTimerRef.current = null; }
  };
  useEffect(() => () => { cleanupSpeech(); const mic = recognitionRef.current; recognitionRef.current = null; mic?.abort(); }, []);

  // ── Fetch interview ────────────────────────────────────────────────────
  const prepareQuestion = useCallback((q, voiceEnabled) => {
    if (!q) return;
    runVersion.current++;
    setTextAnswer('');
    setMicError('');
    confidenceSumRef.current = 0;
    confidenceCountRef.current = 0;
    setPlainEditor(window.matchMedia('(max-width: 767px)').matches);
    setCodeAnswer(q.codeSnippet || '');
    setCodeLanguage(q.codeLanguage || 'javascript');
    setRunResults(null);
    setRunningCode(false);
    setWasVoiceAnswer(false);
    setSpeechConfidence(null);
    setPausesCount(0);
    setSpeechDuration(0);
    setAnswerMode(q.type === 'coding' ? 'code' : voiceEnabled ? 'voice' : 'text');
  }, []);

  const applyClock = useCallback(clock => {
    if (clock.status === 'completed') {
      router.replace(`/reports/${interviewId}`);
      return;
    }
    deadline.current = clock.paused ? null : performance.now() + clock.remainingMs;
    setIsPaused(clock.paused);
    setTimeLeft(Math.ceil(clock.remainingMs / 1000));
  }, [router, interviewId]);

  const syncClock = useCallback(async (action = 'sync') => {
    const version = ++clockRequest.current;
    if (action !== 'sync') setClockBusy(true);
    try {
      const { data } = await api.post(`/interviews/${interviewId}/clock`, { action });
      if (version === clockRequest.current) applyClock(data.data);
    } catch {
      if (action !== 'sync') toast.error('Could not update timer', 'Check your connection and try again.');
    } finally {
      if (action !== 'sync') setClockBusy(false);
    }
  }, [applyClock, interviewId]);

  const fetchInterview = useCallback(async () => {
    try {
      const res = await api.post(`/interviews/${interviewId}/start`);
      if (res.data?.data) {
        const iv = res.data.data.interview;
        if (iv?.status === 'completed') {
          toast.info('Session already completed', 'Opening your scorecard...');
          router.replace(`/reports/${interviewId}`);
          return;
        }
        setInterview(iv);
        setQuestions(res.data.data.questions || []);
        setCurrentIndex(iv.currentQuestionIndex || 0);
        prepareQuestion(res.data.data.questions?.[iv.currentQuestionIndex || 0], iv.voiceEnabled);
        setTotalTime(iv.duration * 60);
        setTotalQuestions(res.data.data.totalQuestions);
        applyClock(res.data.data.clock);
        if (res.data.data.answers) {
          const log = {};
          res.data.data.answers.forEach((a) => { log[a.questionId] = a.codeSubmitted || a.userAnswer; });
          setAnswersLog(log);
        }
      }
    } catch {
      toast.error('Failed to load session'); router.push('/dashboard');
    } finally {
      setLoading(false);
    }
  }, [interviewId, router, prepareQuestion, applyClock]);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) router.push('/login');
    else if (joined && isAuthenticated && interviewId) return scheduleLoad(fetchInterview);
  }, [joined, isAuthenticated, authLoading, interviewId, router, fetchInterview]);

  const busy = submittingAnswer || skippingQuestion || completingInterview || clockBusy;
  useEffect(() => {
    if (interview?.status !== 'active' || completingInterview || clockBusy) return;
    const tick = () => {
      if (deadline.current !== null) setTimeLeft(Math.max(0, Math.ceil((deadline.current - performance.now()) / 1000)));
    };
    const refresh = () => { if (!document.hidden) void syncClock(); };
    const timer = setInterval(tick, 250);
    const sync = setInterval(refresh, 30000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      clearInterval(sync);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [interview?.status, syncClock, completingInterview, clockBusy]);

  const activeQuestion = questions[currentIndex];
  const voice = useQuestionVoice(activeQuestion, interview?.voiceEnabled, busy || isPaused || isRecording || micBusy || timeLeft === 0);
  useEffect(() => {
    if (!isPaused) return;
    const task = setTimeout(() => {
      closeCamera();
      if (recognitionRef.current) stopSpeech();
    }, 0);
    return () => clearTimeout(task);
  }, [isPaused, closeCamera]);

  // Actions
  const handleCompleteInterview = async (alreadySubmitted = false) => {
    const activeQ = questions[currentIndex];
    if (recognitionRef.current) {
      const mic = recognitionRef.current;
      mic.abort();
      mic.onend();
    }
    camera.close();
    setCompletingInterview(true);
    try {
      const hasUnsaved = timeLeft > 0 && !isPaused && !alreadySubmitted && activeQ && !answersLog[activeQ._id] &&
        ((activeQ.type === 'coding' && codeAnswer.trim() && codeAnswer !== activeQ.codeSnippet) ||
         (activeQ.type !== 'coding' && textAnswer.trim()));
      if (hasUnsaved) {
        const payload = { questionId: activeQ._id, userAnswer: activeQ.type === 'coding' ? '' : textAnswer, codeSubmitted: activeQ.type === 'coding' ? codeAnswer : '', codeLanguage };
        if (activeQ.type !== 'coding' && wasVoiceAnswer) { payload.speechConfidence = speechConfidence; payload.pausesCount = pausesCount; payload.speechDuration = speechDuration; }
        try {
          await api.post(`/interviews/${interviewId}/submit-answer`, { ...payload, finish: true });
        } catch (err) {
          if (err.response?.status !== 410) throw err;
        }
      }
      const res = await api.post(`/interviews/${interviewId}/end`);
      if (res.data?.status === 'success') { toast.success('Session complete!', 'Generating your scorecard…'); router.push(`/reports/${interviewId}`); }
    } catch { toast.error('Failed to end session'); }
    finally { setCompletingInterview(false); }
  };

  const onExpire = React.useEffectEvent(() => handleCompleteInterview(true));
  useEffect(() => {
    if (interview && (timeLeft === 0 || currentIndex >= totalQuestions) && !busy && !expired.current) {
      expired.current = true;
      void onExpire();
    }
  }, [timeLeft, busy, interview, currentIndex, totalQuestions]);

  const handleSubmitAnswer = async () => {
    const activeQ = questions[currentIndex];
    if (isRecording) stopSpeech();
    setSubmittingAnswer(true);
    try {
      const payload = { questionId: activeQ._id, userAnswer: activeQ.type === 'coding' ? '' : textAnswer, codeSubmitted: activeQ.type === 'coding' ? codeAnswer : '', codeLanguage };
      if (activeQ.type !== 'coding' && wasVoiceAnswer) { payload.speechConfidence = speechConfidence; payload.pausesCount = pausesCount; payload.speechDuration = speechDuration; }
      const res = await api.post(`/interviews/${interviewId}/submit-answer`, payload);
      if (res.data?.status === 'success') {

        setAnswersLog((p) => ({ ...p, [activeQ._id]: activeQ.type === 'coding' ? codeAnswer : textAnswer }));
        const { nextQuestion } = res.data.data;
        if (nextQuestion) {
          setQuestions((p) => p.some((q) => q._id === nextQuestion._id) ? p : [...p, nextQuestion]);
          prepareQuestion(nextQuestion, interview.voiceEnabled); setCurrentIndex(res.data.data.currentQuestionIndex);
        } else { await handleCompleteInterview(true); }
      }
    } catch { toast.error('Failed to submit answer'); }
    finally { setSubmittingAnswer(false); }
  };

  const handleSkipQuestion = async () => {
    const activeQ = questions[currentIndex];
    if (isRecording) stopSpeech();
    setSkippingQuestion(true);
    try {
      const res = await api.post(`/interviews/${interviewId}/submit-answer`, {
        questionId: activeQ._id,
        userAnswer: activeQ.type === 'coding' ? '// Skipped' : '(Skipped)',
        codeSubmitted: activeQ.type === 'coding' ? '// Skipped' : '',
        codeLanguage,
        isSkipped: true,
      });
      if (res.data?.status === 'success') {
        toast.info('Question skipped');
        setAnswersLog((p) => ({ ...p, [activeQ._id]: '(Skipped)' }));
        const { nextQuestion } = res.data.data;
        if (nextQuestion) { setQuestions((p) => p.some((q) => q._id === nextQuestion._id) ? p : [...p, nextQuestion]); prepareQuestion(nextQuestion, interview.voiceEnabled); setCurrentIndex(res.data.data.currentQuestionIndex); }
        else { await handleCompleteInterview(true); }
      }
    } catch { toast.error('Failed to skip'); }
    finally { setSkippingQuestion(false); }
  };

  const updateCode = value => {
    runVersion.current++;
    setRunningCode(false);
    setRunResults(null);
    setCodeAnswer(value || '');
  };

  const handleRunCode = async () => {
    const activeQ = questions[currentIndex];
    if (!activeQ) return;
    const version = ++runVersion.current;
    setRunningCode(true); setRunResults(null);
    try {
      const res = await api.post('/interviews/run-code', { interviewId, code: codeAnswer, language: codeLanguage, questionId: activeQ._id });
      if (res.data?.status === 'success') {
        if (version !== runVersion.current) return;
        setRunResults(res.data);
        const { passed, total } = res.data.summary;
        toast.info(res.data.estimated ? 'AI estimate' : 'Tests run', `${passed}/${total} passed.`);
      }
    } catch (err) { if (version === runVersion.current) toast.error('Code runner error', err.response?.data?.message || 'Execution failed.'); }
    finally { if (version === runVersion.current) setRunningCode(false); }
  };

  if (authLoading || !isAuthenticated) return <div className="call lobby">Checking your session…</div>;

  const preview = <div className="self tile">
    {camera.stream ? <video ref={attach} autoPlay muted playsInline aria-label="Your camera preview" />
      : <div className="empty-camera"><UserRound size={44}/>{camera.pending ? 'Waiting for permission…' : 'Camera off'}</div>}
    <span className="tag">{isRecording ? <Mic/> : <MicOff/>} You</span>
  </div>;
  const cameraButton = <button disabled={camera.pending} onClick={camera.stream ? camera.close : camera.open}>
    {camera.stream ? <Video/> : <VideoOff/>}
    {camera.stream ? 'Camera off' : camera.error ? 'Retry camera' : 'Enable camera'}
  </button>;

  if (!joined) return <main className="call lobby">
    <div className="check">
      {preview}
      <section>
        <div className="eyebrow"><AudioLines/> Fluent · Video interview</div>
        <h1>Ready to join?</h1>
        <p>Check your framing before you start. Your camera stays on this device.</p>
        <p>Your mic starts muted. When you speak, your browser may use an online service to transcribe your answer. Review it before sending.</p>
        {camera.error && <p className="notice" role="alert">{camera.error}</p>}
        <div className="tools">{cameraButton}
          <button className="primary" disabled={!camera.stream && !camera.error} onClick={() => setJoined(true)}>
            {camera.error ? 'Join without video' : 'Join interview'} <ArrowRight/>
          </button>
        </div>
        <button className="quiet" onClick={() => router.push('/dashboard')}>Back to dashboard</button>
      </section>
    </div>
  </main>;

  if (loading || completingInterview || !interview) return <main className="call lobby" role="status">
    <AudioLines className="animate-pulse"/> {completingInterview ? 'Preparing your scorecard…' : 'Joining your interview…'}
  </main>;

  const isFinal = currentIndex === totalQuestions - 1;
  const isCoding = activeQuestion?.type === 'coding';
  const isAnswered = !!answersLog[activeQuestion?._id];
  const locked = busy || isRecording || micBusy || isPaused || timeLeft === 0;
  const showQuestion = captions || isCoding || voice.error;
  const controls = <div className="tools">
    {!isCoding && <button className={isRecording ? 'live' : 'primary'} disabled={busy || micBusy || isPaused || timeLeft === 0}
      onClick={isRecording ? stopSpeech : startSpeechRecording}>
      {isRecording ? <Square/> : <Mic/>}{micBusy ? 'Please wait…' : isRecording ? 'Stop speaking' : 'Speak'}
    </button>}
    {cameraButton}
    <button disabled={locked} onClick={voice.speaking ? voice.cancel : voice.play}>
      {voice.speaking ? <Square/> : <Volume2/>}{voice.speaking ? 'Stop audio' : 'Listen'}
    </button>
    {!isCoding && <button aria-pressed={!!showQuestion} disabled={!!voice.error} onClick={() => setCaptions(!captions)}><Captions/>Transcript</button>}
  </div>;

  return <main className="call room">
    <header inert={isPaused}>
      <AudioLines className="brand"/>
      <strong className="truncate">{interview.role || 'Mock interview'}</strong>
      <span className="timer" data-warning={timeLeft < totalTime * .25}><Clock3/>{fmtTime(timeLeft)}</span>
      <button id="arena-pause-btn" aria-label="Pause interview" disabled={busy || !timeLeft || micBusy} onClick={() => {
        voice.cancel();
        if (isRecording) stopSpeech();
        void syncClock('pause');
      }}><Pause/></button>
      <button id="arena-end-btn" className="end" disabled={busy || micBusy || isRecording}
        onClick={() => { if (window.confirm('Finish the interview and save your current answer?')) handleCompleteInterview(); }}>
        <PhoneOff/> End
      </button>
    </header>
    {activeQuestion && timeLeft > 0 ? <div className="call-grid" data-code={isCoding} inert={isPaused}>
      <section className="stage">
        <div className="tiles">
          <div className="host tile" data-speaking={voice.speaking}>
            <div className="orb"><AudioLines/></div>
            <p role="status">{voice.speaking ? 'Speaking…' : isRecording ? 'Listening…' : submittingAnswer || skippingQuestion ? 'Thinking…' : isCoding ? 'Coding exercise' : 'Your turn'}</p>
            <span className="tag">Fluent · AI interviewer</span>
          </div>
          {preview}
        </div>
        {controls}
        {(camera.error || voice.error) && <p className="notice" role="alert">{camera.error || voice.error}</p>}
      </section>

      <section className="notes">
        <div className="scroll">
          <div className="eyebrow">{isCoding ? 'Coding exercise' : 'Question'} {currentIndex + 1} of {totalQuestions}</div>
          <progress value={currentIndex + 1} max={totalQuestions} aria-label="Question progress"/>
          {showQuestion ? <div key={activeQuestion._id} className="prompt">
            <QuestionText text={activeQuestion.text || activeQuestion.question}/>
            {activeQuestion.hints?.length > 0 && <details><summary>Hint</summary>{Array.isArray(activeQuestion.hints) ? activeQuestion.hints[0] : activeQuestion.hints}</details>}
          </div> : <p>Question hidden. Select Listen to replay it.</p>}
          {isCoding ? <div className="coding">
                {/* Code mode */}
                {answerMode === 'code' && (
                  <div>
                    <div className="editor-controls flex-wrap flex items-center gap-3 px-5 py-3 border-b border-bone">
                      <select
                        value={codeLanguage}
                        onChange={(e) => { runVersion.current++; setRunningCode(false); setCodeLanguage(e.target.value); setRunResults(null); }}
                        aria-label="Code language"
                        id="arena-code-lang"
                        className="bg-white border border-bone rounded-lg text-navy text-[12px] px-2.5 py-1.5 cursor-pointer outline-none font-mono"
                      >
                        {['javascript', 'python', 'java', 'cpp', 'go', 'rust'].map((l) => (
                          <option key={l} value={l} className="bg-white text-navy">{l}</option>
                        ))}
                      </select>
                      <button
                        type="button"
                        className="editor-mode"
                        disabled={monacoStatus === 'offline'}
                        onClick={() => setPlainEditor(current => !current)}
                      >
                        {monacoStatus === 'offline' ? 'Monaco offline' : plainEditor ? 'Use Monaco' : 'Use plain text'}
                      </button>
                      <button
                        onClick={handleRunCode}
                        disabled={busy || runningCode || isAnswered || !codeAnswer.trim()}
                        id="arena-run-code"
                        className="px-3.5 py-1.5 text-[12px] font-semibold bg-cobalt border-none rounded-lg text-white cursor-pointer flex items-center gap-1.5 hover:bg-cobalt-hover disabled:opacity-50"
                      >
                        {runningCode ? <><span className="inline-block w-3 h-3 border-2 border-white/25 border-t-white rounded-full animate-spin" />Running…</> : <>Check with AI</>}
                      </button>
                    </div>

                    <div className="arena-editor h-[42vh] min-h-64">
                      {plainEditor || monacoStatus !== 'ready' ? (
                        <textarea
                          id="arena-code-answer"
                          aria-label="Code editor"
                          value={codeAnswer}
                          onChange={event => updateCode(event.target.value)}
                          autoCapitalize="off" autoCorrect="off" spellCheck={false}
                          className="w-full h-full block resize-none bg-white text-navy p-4 font-mono leading-relaxed"
                        />
                      ) : (
                        <Editor
                          height="100%"
                          language={codeLanguage}
                          value={codeAnswer}
                          onChange={updateCode}
                          theme="vs"
                          options={{ automaticLayout: true, fontSize: 14, minimap: { enabled: false }, lineNumbers: 'on', wordWrap: 'on', scrollBeyondLastLine: false, padding: { top: 12, bottom: 12 }, fontFamily: 'JetBrains Mono, Fira Code, monospace' }}
                        />
                      )}
                    </div>

                    {runResults && (
                      <div className="px-5 py-3.5 border-t border-bone">
                        <p className="text-[12px] text-steel mb-2 font-semibold tracking-[0.06em] uppercase">
                          {runResults.estimated ? 'AI estimate' : 'Results'} — {runResults.summary?.passed}/{runResults.summary?.total} tests passed
                        </p>
                        {runResults.results?.map((r, i) => (
                          <div key={i} className="flex items-start gap-2 mb-1.5">
                            <span className={`text-[12px] shrink-0 ${r.passed ? 'text-success' : 'text-error'}`}>
                              {r.passed ? '✓' : '✗'}
                            </span>
                            <span className="font-mono text-[12px] text-steel break-all">
                              {r.description || `Test ${i + 1}: input(${r.input}) → expected ${r.expected}, got ${r.actual}`}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

          </div> : <>
            <label>Spoken English
              <select value={speechLocale} disabled={locked} onChange={event => {
                setSpeechLocale(event.target.value);
                setMicError('');
              }} className="ml-auto rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-white">
                <option value="en-IN">India</option>
                <option value="en-US">United States</option>
                <option value="en-GB">United Kingdom</option>
              </select>
            </label>
            <label htmlFor="arena-text-answer">{isRecording ? <Mic/> : <Keyboard/>}
              {isRecording ? 'Live transcript' : 'Your answer'} {speechDuration > 0 && fmtTime(speechDuration)}
            </label>
            {micError && <p role="alert" className="notice">{micError}</p>}
            <textarea id="arena-text-answer" value={textAnswer + interim} readOnly={locked}
              onChange={event => setTextAnswer(event.target.value)}
              ref={field => { if (field && isRecording) field.scrollTop = field.scrollHeight; }}
              placeholder={isRecording ? 'Listening…' : 'Select Speak to answer out loud, or type here.'}/>
            <small>{isRecording ? 'Select Stop speaking to review your answer.' : 'You can edit the transcript before sending.'}</small>
          </>}
          {currentIndex > 0 && <details key={currentIndex}>
            <summary>Previous answers ({currentIndex})</summary>
            {questions.slice(0, currentIndex).map(q => <div key={q._id}>
              <strong><QuestionText text={q.text || q.question}/></strong><p className="whitespace-pre-wrap">{answersLog[q._id]}</p>
            </div>)}
          </details>}
        </div>
        <div className="send">
          <button id="arena-skip-btn" disabled={locked || isAnswered} onClick={handleSkipQuestion}>Skip</button>
          <button id="arena-submit-btn" className="primary" disabled={locked || isAnswered || !(isCoding ? codeAnswer : textAnswer).trim()} onClick={handleSubmitAnswer}>
            {submittingAnswer ? 'Sending…' : isFinal ? 'Finish interview' : 'Next question'} <ArrowRight/>
          </button>
        </div>
      </section>
    </div> : <div className="lobby">Session finished. Select End to retry saving if needed.</div>}
    {isPaused && <div className="lobby pause" role="dialog" aria-modal="true">
      <h1>Interview paused</h1>
      <p>Timer stopped. Camera and microphone off.</p>
      <button autoFocus id="arena-resume-btn" className="primary" disabled={busy} onClick={() => syncClock('resume')}><Play/> Resume interview</button>
    </div>}
  </main>;
}
