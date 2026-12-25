import { useState, useCallback, useRef, useEffect } from 'react';

export function useCamera() {
  const [stream, setStream] = useState(null);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const current = useRef(null);
  const request = useRef(0);
  const release = useCallback(() => {
    request.current++;
    current.current?.getTracks().forEach(track => track.stop());
    current.current = null;
  }, []);
  useEffect(() => release, [release]);

  const close = useCallback(() => {
    release();
    setStream(null);
    setPending(false);
    setError('');
  }, [release]);

  async function open() {
    close();
    const id = request.current;
    setPending(true);
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        setError('Camera unavailable. Use a supported browser on HTTPS or localhost.');
        return;
      }
      const media = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1280 } }, audio: false,
      });
      if (id !== request.current) {
        media.getTracks().forEach(track => track.stop());
        return;
      }
      current.current = media;
      media.getVideoTracks()[0].onended = () => {
        if (id !== request.current) return;
        close();
        setError('Camera disconnected. Reconnect it and try again.');
      };
      setStream(media);
    } catch (err) {
      if (id === request.current) setError(err.name === 'NotAllowedError'
        ? 'Allow camera access in your site settings and try again.'
        : 'Check your camera and close any other app using it, then try again.');
    } finally {
      if (id === request.current) setPending(false);
    }
  }
  const attach = useCallback(video => {
    if (video) video.srcObject = stream;
  }, [stream]);
  return { stream, error, pending, open, close, attach };
}

export function useQuestionVoice(question, autoPlay, blocked) {
  const [speaking, setSpeaking] = useState(false);
  const [error, setError] = useState('');
  const utterance = useRef(null);
  const cancel = useCallback(() => {
    if (!utterance.current) return;
    utterance.current = null;
    window.speechSynthesis.cancel();
    setSpeaking(false);
  }, []);
  const play = useCallback(() => {
    if (blocked || !question) return;
    cancel();
    const unavailable = 'Voice unavailable. Read the question or try Listen again.';
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
      setError(unavailable);
      return;
    }
    const speech = new SpeechSynthesisUtterance((question.text || question.question || '').replace(/[`*]/g, ''));
    speech.lang = 'en-IN';
    const voices = window.speechSynthesis.getVoices();
    const indian = voices.find(v => /^en[-_]IN\b/i.test(v.lang))
      || voices.find(v => /^en/i.test(v.lang) && /\bIndia(n)?\b/i.test(v.name));
    if (indian) speech.voice = indian;
    speech.rate = 0.97;
    utterance.current = speech;
    setSpeaking(true);
    setError('');
    speech.onend = speech.onerror = event => {
      if (utterance.current !== speech) return;
      utterance.current = null;
      setSpeaking(false);
      if (event.type === 'error') setError(unavailable);
    };
    try { window.speechSynthesis.speak(speech); }
    catch { cancel(); setError(unavailable); }
  }, [question, blocked, cancel]);

  const last = useRef(null);
  useEffect(() => {
    if (blocked || !question || last.current === question) return;
    const synth = window.speechSynthesis;
    const waitForVoices = autoPlay && synth && !synth.getVoices().length;
    const start = () => {
      if (last.current === question) return;
      last.current = question;
      setError('');
      if (autoPlay) play();
    };
    const task = setTimeout(start, waitForVoices ? 750 : 0);
    if (waitForVoices) synth.addEventListener('voiceschanged', start);
    return () => {
      clearTimeout(task);
      synth?.removeEventListener('voiceschanged', start);
    };
  }, [question, autoPlay, blocked, play]);
  useEffect(() => cancel, [question, blocked, cancel]);
  return { speaking, error, cancel, play };
}
