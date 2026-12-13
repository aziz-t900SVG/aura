import { useCallback, useEffect, useRef, useState } from 'react';

const Recognition = typeof window !== 'undefined'
  ? window.SpeechRecognition || window.webkitSpeechRecognition
  : undefined;

/**
 * Browser voice: speech recognition (Chrome/Edge/Safari) plus speech synthesis.
 * The microphone is only opened after an explicit user action.
 */
export function useVoice({ onResult } = {}) {
  const [supported] = useState(() => Boolean(Recognition));
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');
  const [transcript, setTranscript] = useState('');
  const [level, setLevel] = useState(0);
  const [speaking, setSpeaking] = useState(false);
  const [voices, setVoices] = useState([]);
  const [error, setError] = useState(null);
  const [micReady, setMicReady] = useState(false);

  const recognitionRef = useRef(null);
  const streamRef = useRef(null);
  const audioRef = useRef(null);
  const analyserRef = useRef(null);
  const rafRef = useRef(0);
  const resultHandler = useRef(onResult);
  resultHandler.current = onResult;

  useEffect(() => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return undefined;
    const load = () => setVoices(window.speechSynthesis.getVoices() || []);
    load();
    window.speechSynthesis.addEventListener('voiceschanged', load);
    return () => window.speechSynthesis.removeEventListener('voiceschanged', load);
  }, []);

  const stopMeter = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    analyserRef.current = null;
    setLevel(0);
  }, []);

  const closeStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (audioRef.current) {
      audioRef.current.disconnect?.();
      audioRef.current = null;
    }
    setMicReady(false);
    stopMeter();
  }, [stopMeter]);

  /** Explicit microphone permission + amplitude meter for the waveform. */
  const enableMic = useCallback(async () => {
    if (streamRef.current) return true;
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('This browser does not expose a microphone to web pages.');
      return false;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      streamRef.current = stream;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const context = new AudioCtx();
      const source = context.createMediaStreamSource(stream);
      const analyser = context.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.75;
      source.connect(analyser);
      audioRef.current = { context, source };
      analyserRef.current = analyser;
      setMicReady(true);
      setError(null);

      const data = new Uint8Array(analyser.frequencyBinCount);
      let last = 0;
      const tick = (time) => {
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i += 1) {
          const v = (data[i] - 128) / 128;
          sum += v * v;
        }
        if (time - last > 90) {
          setLevel(Math.min(1, Math.sqrt(sum / data.length) * 3.2));
          last = time;
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
      return true;
    } catch (caught) {
      setError(caught?.name === 'NotAllowedError'
        ? 'Microphone permission was blocked. Allow it in the browser site settings and try again.'
        : 'No microphone was available.');
      return false;
    }
  }, []);

  const startListening = useCallback(async () => {
    if (!Recognition) {
      setError('Speech recognition is not available in this browser. Chrome, Edge and Safari support it.');
      return false;
    }
    await enableMic();
    try {
      const recognition = new Recognition();
      recognition.lang = document.documentElement.lang || 'en-US';
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      recognition.onresult = (event) => {
        let finalText = '';
        let partial = '';
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const result = event.results[i];
          if (result.isFinal) finalText += result[0].transcript;
          else partial += result[0].transcript;
        }
        setInterim(partial);
        if (finalText) {
          setInterim('');
          const cleaned = finalText.trim();
          setTranscript((current) => (current ? `${current} ${cleaned}` : cleaned));
          resultHandler.current?.(cleaned);
        }
      };
      recognition.onerror = (event) => {
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setError('Microphone permission was blocked for speech recognition.');
        } else if (event.error === 'no-speech') {
          setError('I did not catch any speech. Try again.');
        } else if (event.error !== 'aborted') {
          setError(`Speech recognition error: ${event.error}`);
        }
      };
      recognition.onend = () => {
        setListening(false);
        setInterim('');
        closeStream();
      };

      recognitionRef.current = recognition;
      recognition.start();
      setListening(true);
      setError(null);
      return true;
    } catch {
      setError('Speech recognition could not start.');
      return false;
    }
  }, [closeStream, enableMic]);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    setListening(false);
    setInterim('');
    closeStream();
  }, [closeStream]);

  const speak = useCallback((text, { rate = 1, voiceName = '' } = {}) => {
    if (!text || typeof window === 'undefined' || !window.speechSynthesis) return;
    const clean = text
      .replace(/```[\s\S]*?```/g, ' code block ')
      .replace(/\$\$[\s\S]*?\$\$/g, ' formula ')
      .replace(/[*_#>`]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 1200);
    if (!clean) return;

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(clean);
    const all = window.speechSynthesis.getVoices() || [];
    const chosen = voiceName ? all.find((voice) => voice.name === voiceName) : null;
    if (chosen) utterance.voice = chosen;
    utterance.rate = rate;
    utterance.pitch = 1;
    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utterance);
  }, []);

  const stopSpeaking = useCallback(() => {
    window.speechSynthesis?.cancel();
    setSpeaking(false);
  }, []);

  useEffect(() => () => {
    recognitionRef.current?.abort?.();
    closeStream();
    window.speechSynthesis?.cancel();
  }, [closeStream]);

  const resetTranscript = useCallback(() => setTranscript(''), []);

  return {
    supported,
    listening,
    interim,
    transcript,
    resetTranscript,
    level,
    speaking,
    voices,
    error,
    micReady,
    analyserRef,
    setError,
    enableMic,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
  };
}
