"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Mic } from "lucide-react";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  readonly isFinal?: boolean;
  readonly length: number;
  [index: number]: SpeechRecognitionAlternativeLike | undefined;
}

interface SpeechRecognitionEventLike {
  readonly resultIndex: number;
  readonly results: {
    readonly length: number;
    [index: number]: SpeechRecognitionResultLike | undefined;
  };
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

interface SpeechWindow {
  SpeechRecognition?: SpeechRecognitionCtor;
  webkitSpeechRecognition?: SpeechRecognitionCtor;
}

const COPY = {
  en: {
    label: "Voice search — say what you want to buy",
    listening: "Listening… tap to stop",
    idle: "Speak",
    unsupported: "Voice search is not available",
  },
  bn: {
    label: "ভয়েস সার্চ — কী কিনতে চান বলুন",
    listening: "শুনছি… থামাতে ট্যাপ করুন",
    idle: "বলুন",
    unsupported: "ভয়েস সার্চ সমর্থিত নয়",
  },
} as const;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const speechWindow = window as unknown as SpeechWindow;
  return (
    speechWindow.SpeechRecognition ??
    speechWindow.webkitSpeechRecognition ??
    null
  );
}

export function VoiceSearchButton({
  locale,
  onTranscript,
  className = "",
}: {
  locale: "en" | "bn";
  onTranscript: (text: string) => void;
  className?: string;
}) {
  const c = COPY[locale];
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const onTranscriptRef = useRef(onTranscript);

  useEffect(() => {
    onTranscriptRef.current = onTranscript;
  }, [onTranscript]);

  useEffect(() => {
    setSupported(getSpeechRecognitionCtor() !== null);
  }, []);

  useEffect(() => {
    return () => {
      const recognition = recognitionRef.current;
      recognitionRef.current = null;
      if (recognition) {
        recognition.onresult = null;
        recognition.onerror = null;
        recognition.onend = null;
        try {
          recognition.abort();
        } catch {
          // Browser may already have stopped the session.
        }
      }
    };
  }, []);

  const stopRecognition = useCallback(() => {
    const recognition = recognitionRef.current;
    if (!recognition) {
      setListening(false);
      return;
    }
    try {
      recognition.stop();
    } catch {
      setListening(false);
    }
  }, []);

  const startRecognition = useCallback(() => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setSupported(false);
      return;
    }

    const recognition = new Ctor();
    recognition.lang = locale === "bn" ? "bn-BD" : "en-US";
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        if (!result) continue;
        const transcript = result[0]?.transcript?.trim() ?? "";
        if (transcript) {
          onTranscriptRef.current(transcript);
          break;
        }
      }
    };
    recognition.onerror = () => {
      setListening(false);
    };
    recognition.onend = () => {
      setListening(false);
      if (recognitionRef.current === recognition) {
        recognitionRef.current = null;
      }
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
      setListening(true);
    } catch {
      recognitionRef.current = null;
      setListening(false);
    }
  }, [locale]);

  if (!supported) return null;

  return (
    <button
      type="button"
      onClick={listening ? stopRecognition : startRecognition}
      aria-label={listening ? c.listening : c.label}
      aria-pressed={listening}
      title={listening ? c.listening : c.label}
      className={`haat-press relative inline-flex min-h-[44px] items-center gap-2 rounded-full border px-4 text-xs font-medium ${
        listening
          ? "border-accent bg-accent/10 text-accent"
          : "border-border bg-surface text-ink hover:border-primary hover:bg-surface-warm"
      } ${className}`}
    >
      <span className="relative inline-flex h-4 w-4 items-center justify-center">
        {listening && (
          <span
            aria-hidden="true"
            className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent/50 motion-reduce:animate-none"
          />
        )}
        <Mic
          className={`relative h-4 w-4 ${listening ? "text-accent" : "text-primary"}`}
          aria-hidden="true"
        />
      </span>
      <span>{listening ? c.listening : c.idle}</span>
    </button>
  );
}
