"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { SPEECH_LOCALE, type Lang } from "@/lib/i18n";

/* Safari speech recognition (free, on by default when iPad Dictation is
   on). Verified on the kiosk iPad 2026-12-30 with this exact setup. */
interface SpeechAlt { transcript: string }
interface SpeechResult { isFinal: boolean; length: number; [i: number]: SpeechAlt }
interface SpeechEvent { results: { length: number; [i: number]: SpeechResult } }
interface Recognizer {
  lang: string; interimResults: boolean; continuous: boolean; maxAlternatives: number;
  onresult: ((e: SpeechEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void; stop(): void; abort(): void;
}
type SpeechWindow = Window & {
  SpeechRecognition?: new () => Recognizer; webkitSpeechRecognition?: new () => Recognizer;
};
export type VoiceError = "silent" | "network" | "unavailable";
const NO_ANSWER_MS = 8000; // Safari can listen forever without an event
const PAUSE_MS = 1300;     // Safari does not always mark a result final

/* Safari may hand the page a playback-only audio session, which hears silence. */
const audioSession = (type: string): void => {
  try {
    const s = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
    if (s) s.type = type;
  } catch { /* older Safari */ }
};

export function useVoiceSearch({ lang, onHeard, onError }: {
  lang: Lang; onHeard: (alternatives: string[]) => void; onError: (e: VoiceError) => void;
}) {
  const [available, setAvailable] = useState(false);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const live = useRef<{ cancel: () => void; finish: () => void } | null>(null);
  const handlers = useRef({ onHeard, onError });
  useEffect(() => { handlers.current = { onHeard, onError }; });

  const recheck = useCallback(() => {
    const w = window as SpeechWindow;
    setAvailable(Boolean(w.SpeechRecognition ?? w.webkitSpeechRecognition));
  }, []);
  useEffect(() => { recheck(); return () => live.current?.cancel(); }, [recheck]);

  const cancel = useCallback(() => live.current?.cancel(), []);
  const toggle = useCallback(() => {
    if (live.current) { live.current.finish(); return; }
    const w = window as SpeechWindow;
    const Speech = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Speech) { setAvailable(false); return; }
    const rec = new Speech();
    let alternatives: string[] = [];
    let open = true;
    let pause: ReturnType<typeof setTimeout> | undefined;
    const close = (): boolean => {
      if (!open) return false;
      open = false; live.current = null;
      clearTimeout(pause); clearTimeout(limit);
      rec.onresult = rec.onerror = rec.onend = null;
      try { rec.stop(); } catch { /* already stopped */ }
      audioSession("auto"); setListening(false); setInterim("");
      return true;
    };
    const finish = (error?: string) => {
      if (!close()) return;
      if (alternatives.length) { handlers.current.onHeard(alternatives); return; }
      if (error === "not-allowed" || error === "service-not-allowed" || error === "audio-capture"
        || error === "language-not-supported") {
        setAvailable(false); handlers.current.onError("unavailable");
      } else handlers.current.onError(error === "network" ? "network" : "silent");
    };
    const limit = setTimeout(() => finish(), NO_ANSWER_MS);
    live.current = { cancel: close, finish: () => finish() };
    rec.lang = SPEECH_LOCALE[lang];
    rec.interimResults = true; rec.continuous = false; rec.maxAlternatives = 5;
    rec.onresult = (e) => {
      const results = Array.from({ length: e.results.length }, (_, i) => e.results[i]);
      const n = Math.max(0, ...results.map((r) => r.length));
      alternatives = [...new Set(Array.from({ length: n }, (_, k) =>
        results.map((r) => (k < r.length ? r[k] : r[0]).transcript.trim()).join(" ").trim()))].filter(Boolean);
      setInterim(alternatives[0] ?? "");
      clearTimeout(limit); clearTimeout(pause);
      pause = setTimeout(() => finish(), results[results.length - 1]?.isFinal ? 100 : PAUSE_MS);
    };
    rec.onerror = (e) => finish(e.error);
    rec.onend = () => finish();
    setInterim(""); setListening(true);
    audioSession("play-and-record");
    // A throw here is usually the previous session still closing: try again later
    try { rec.start(); } catch { finish(); }
  }, [lang]);

  return { available, listening, interim, toggle, cancel, recheck };
}
