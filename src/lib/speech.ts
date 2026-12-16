"use client";

import { clamp } from "@/lib/utils";
import type { PronunciationAccent } from "@/types/domain";

export interface SpeakOptions {
  accent?: PronunciationAccent;
  rate?: number;
  onEnd?: () => void;
  onError?: () => void;
}

export function isSpeechSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

function pickVoice(accent: PronunciationAccent): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices();
  if (voices.length === 0) return null;

  const target = accent === "uk" ? "en-GB" : "en-US";
  return (
    voices.find((voice) => voice.lang === target) ??
    voices.find((voice) => voice.lang.replace("_", "-").startsWith(target)) ??
    voices.find((voice) => voice.lang.toLowerCase().startsWith("en")) ??
    null
  );
}

export function speak(text: string, options: SpeakOptions = {}): boolean {
  if (!isSpeechSupported() || !text.trim()) return false;

  const synth = window.speechSynthesis;
  synth.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  const accent = options.accent ?? "us";
  utterance.lang = accent === "uk" ? "en-GB" : "en-US";
  utterance.rate = clamp(options.rate ?? 1, 0.5, 1.5);

  const voice = pickVoice(accent);
  if (voice) utterance.voice = voice;

  utterance.onend = () => options.onEnd?.();
  utterance.onerror = () => options.onError?.();

  synth.speak(utterance);
  return true;
}

export function stopSpeaking(): void {
  if (isSpeechSupported()) window.speechSynthesis.cancel();
}

export function primeVoices(): void {
  if (!isSpeechSupported()) return;
  // Some browsers populate the voice list lazily after the first call.
  window.speechSynthesis.getVoices();
}

export function hasVoiceForAccent(accent: PronunciationAccent): boolean {
  if (!isSpeechSupported()) return false;
  return pickVoice(accent) !== null;
}
