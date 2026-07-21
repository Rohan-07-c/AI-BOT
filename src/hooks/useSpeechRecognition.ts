import { useState, useEffect, useRef, useCallback } from 'react';

// Browser Speech Recognition interface shim
interface ISpeechRecognition {
  start(): void;
  stop(): void;
  abort(): void;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  lang: string;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((e: any) => void) | null;
  onresult: ((e: any) => void) | null;
}

type SpeechRecognitionConstructor = new () => ISpeechRecognition;

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

export type SpeechState = 'idle' | 'listening' | 'processing' | 'unsupported';

interface UseSpeechRecognitionReturn {
  state: SpeechState;
  interimText: string;
  startListening: () => void;
  stopListening: () => void;
  isSupported: boolean;
}

export function useSpeechRecognition(
  onResult: (finalText: string) => void,
): UseSpeechRecognitionReturn {
  const [state, setState] = useState<SpeechState>(() => {
    const SR = typeof window !== 'undefined' && (window.SpeechRecognition ?? window.webkitSpeechRecognition);
    return SR ? 'idle' : 'unsupported';
  });
  const [interimText, setInterimText] = useState('');
  const recognitionRef = useRef<ISpeechRecognition | null>(null);
  const finalBufferRef = useRef('');

  // Keep latest onResult callback reference stable to avoid recreating startListening
  const onResultRef = useRef(onResult);
  useEffect(() => {
    onResultRef.current = onResult;
  }, [onResult]);

  const isSupported = state !== 'unsupported';

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        try { recognitionRef.current.abort(); } catch {}
      }
    }
  }, []);

  const startListening = useCallback(() => {
    if (state === 'unsupported') return;

    const SR = window.SpeechRecognition ?? window.webkitSpeechRecognition;
    if (!SR) return;

    // Abort any existing running recognition before starting
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {}
    }

    const rec = new SR();
    recognitionRef.current = rec;
    finalBufferRef.current = '';

    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = 'en-US';
    rec.maxAlternatives = 1;

    rec.onstart = () => {
      setState('listening');
      setInterimText('');
    };

    rec.onresult = (event: SpeechRecognitionEvent) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          finalBufferRef.current += result[0].transcript + ' ';
        } else {
          interim += result[0].transcript;
        }
      }
      setInterimText(interim);
      const combined = (finalBufferRef.current + interim).trim();
      onResultRef.current(combined);
    };

    rec.onend = () => {
      setInterimText('');
      setState('idle');
      const final = finalBufferRef.current.trim();
      if (final) {
        onResultRef.current(final);
      }
    };

    rec.onerror = (event: SpeechRecognitionErrorEvent) => {
      if (event.error === 'no-speech') {
        // Silence detected; continuous mode continues listening until explicitly stopped
        return;
      }
      console.warn('SpeechRecognition error:', event.error);
      setState('idle');
    };

    try {
      rec.start();
    } catch (err) {
      console.error('Failed to start SpeechRecognition:', err);
      setState('idle');
    }
  }, [state]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try { recognitionRef.current.abort(); } catch {}
      }
    };
  }, []);

  return { state, interimText, startListening, stopListening, isSupported };
}
