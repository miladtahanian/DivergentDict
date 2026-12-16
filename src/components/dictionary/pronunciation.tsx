"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Volume2 } from "lucide-react";
import { speak } from "@/lib/speech";
import { cn } from "@/lib/utils";
import type { DictionaryEntry } from "@/types/domain";
import { useOptionalSession } from "@/components/providers/session-provider";

function findAudio(entry: DictionaryEntry, accent: "us" | "uk"): string | null {
  const marker = accent === "us" ? "-us." : "-uk.";
  const match = entry.phonetics.find(
    (item) => item.audio && (item.audio.includes(marker) || item.audio.includes(`/${accent}/`)),
  );
  return match?.audio ?? null;
}

export function Pronunciation({
  entry,
  word,
  className,
}: {
  entry?: DictionaryEntry | null;
  word: string;
  className?: string;
}) {
  const t = useTranslations("dictionary");
  const session = useOptionalSession();
  const speechRate = session?.settings.speech_rate ?? 1;
  const [fallbackUsed, setFallbackUsed] = useState(false);
  const [playing, setPlaying] = useState<"us" | "uk" | null>(null);

  const play = async (accent: "us" | "uk") => {
    if (!entry && !word) return;
    setPlaying(accent);

    const audioUrl = entry ? findAudio(entry, accent) : null;
    if (audioUrl) {
      try {
        const audio = new Audio(audioUrl);
        audio.onended = () => setPlaying(null);
        audio.onerror = () => {
          const ok = speak(word, { accent, rate: speechRate });
          setFallbackUsed(true);
          if (!ok) setPlaying(null);
        };
        await audio.play();
        return;
      } catch {
        // fall back to the browser voice below
      }
    }

    const started = speak(word, {
      accent,
      rate: speechRate,
      onEnd: () => setPlaying(null),
      onError: () => setPlaying(null),
    });
    if (started) setFallbackUsed(true);
    else setPlaying(null);
  };

  const preferred = session?.profile.pronunciation_accent ?? "us";

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      {(["us", "uk"] as const).map((accent) => (
        <button
          key={accent}
          type="button"
          onClick={() => void play(accent)}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
            playing === accent
              ? "border-primary bg-primary/10 text-primary"
              : "border-border bg-surface text-muted hover:border-primary/40 hover:text-foreground",
            preferred === accent && playing !== accent && "border-primary/25",
          )}
          aria-label={accent === "us" ? t("american") : t("british")}
        >
          <Volume2 className={cn("size-3.5", playing === accent && "animate-pulse")} />
          {accent === "us" ? t("audioUS") : t("audioUK")}
        </button>
      ))}
      {fallbackUsed ? (
        <span className="text-[10px] leading-5 text-muted">{t("browserVoiceNote")}</span>
      ) : null}
    </div>
  );
}
