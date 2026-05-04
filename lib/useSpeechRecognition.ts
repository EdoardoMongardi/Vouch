"use client";
import { useCallback, useEffect, useRef, useState } from "react";

// Minimal cross-browser SpeechRecognition shape (Web Speech API is not in lib.dom for all envs).
type SpeechRecognitionEventLike = {
  resultIndex: number;
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string };
  }>;
};
type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

function getCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

type Opts = {
  onFinalText: (text: string) => void;
  onInterimText?: (text: string) => void;
  lang?: string;
};

export function useSpeechRecognition({ onFinalText, onInterimText, lang = "en-US" }: Opts) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const recRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    const Ctor = getCtor();
    setSupported(Boolean(Ctor));
  }, []);

  const start = useCallback(() => {
    setError(null);
    const Ctor = getCtor();
    if (!Ctor) {
      setError("not supported in this browser");
      return;
    }
    try {
      const rec = new Ctor();
      rec.lang = lang;
      rec.interimResults = true;
      rec.continuous = true;
      rec.onresult = (e) => {
        let finalText = "";
        let interim = "";
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const res = e.results[i];
          const chunk = res[0].transcript;
          if (res.isFinal) finalText += chunk;
          else interim += chunk;
        }
        if (finalText) onFinalText(finalText.trim());
        if (interim && onInterimText) onInterimText(interim);
      };
      rec.onerror = (ev) => {
        setError(ev.error || "speech error");
        setListening(false);
      };
      rec.onend = () => setListening(false);
      rec.start();
      recRef.current = rec;
      setListening(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "failed to start");
      setListening(false);
    }
  }, [lang, onFinalText, onInterimText]);

  const stop = useCallback(() => {
    recRef.current?.stop();
    recRef.current = null;
    setListening(false);
  }, []);

  const toggle = useCallback(() => {
    if (listening) stop();
    else start();
  }, [listening, start, stop]);

  useEffect(() => {
    return () => recRef.current?.stop();
  }, []);

  return { supported, listening, error, start, stop, toggle };
}
