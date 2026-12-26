"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { ArrowRight, Loader2, Search, X } from "lucide-react";
import { cn, normalizeWord } from "@/lib/utils";
import { fetchSuggestions } from "@/lib/api/dictionary";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { Button } from "@/components/ui/button";

export function WordSearch({
  initialValue = "",
  autoFocus = false,
  compact = false,
  className,
  onNavigate,
}: {
  initialValue?: string;
  autoFocus?: boolean;
  compact?: boolean;
  className?: string;
  onNavigate?: () => void;
}) {
  const t = useTranslations("dictionary");
  const router = useRouter();
  const [value, setValue] = useState(initialValue);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const debounced = useDebouncedValue(value, 220);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setValue(initialValue);
  }, [initialValue]);

  useEffect(() => {
    const query = debounced.trim();
    if (query.length < 2) {
      setSuggestions([]);
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    fetchSuggestions(query)
      .then((words) => {
        if (active) setSuggestions(words);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [debounced]);

  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const options = useMemo(() => {
    const seen = new Set<string>();
    return suggestions.filter((word) => {
      const key = word.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [suggestions]);

  const go = (word: string) => {
    const normalized = normalizeWord(word);
    if (!normalized) return;
    setOpen(false);
    setActiveIndex(-1);
    onNavigate?.();
    router.push(`/dictionary/word/?w=${encodeURIComponent(normalized)}`);
  };

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (activeIndex >= 0 && options[activeIndex]) go(options[activeIndex]!);
          else go(value);
        }}
        role="search"
      >
        <div className="relative">
          <Search className="pointer-events-none absolute inset-y-0 start-4 my-auto size-4 text-muted" />
          <input
            type="search"
            value={value}
            autoFocus={autoFocus}
            onChange={(event) => {
              setValue(event.target.value);
              setOpen(true);
              setActiveIndex(-1);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown") {
                event.preventDefault();
                setOpen(true);
                setActiveIndex((index) => Math.min(index + 1, options.length - 1));
              } else if (event.key === "ArrowUp") {
                event.preventDefault();
                setActiveIndex((index) => Math.max(index - 1, -1));
              } else if (event.key === "Escape") {
                setOpen(false);
                setActiveIndex(-1);
              }
            }}
            aria-label={t("searchPlaceholder")}
            aria-autocomplete="list"
            aria-expanded={open && options.length > 0}
            aria-controls="word-suggestions"
            placeholder={t("searchPlaceholder")}
            className={cn(
              "w-full rounded-2xl border border-border bg-surface text-foreground shadow-sm transition-colors placeholder:text-muted/70 focus-visible:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20",
              compact ? "h-10 pe-24 ps-10 text-sm" : "h-14 pe-32 ps-12 text-base",
            )}
          />
          {value ? (
            <button
              type="button"
              onClick={() => {
                setValue("");
                setSuggestions([]);
              }}
              className={cn(
                "absolute inset-y-0 end-20 my-auto flex size-7 items-center justify-center rounded-lg text-muted transition-colors hover:bg-accent hover:text-foreground",
                compact && "end-16",
              )}
              aria-label={t("searchButton")}
            >
              <X className="size-4" />
            </button>
          ) : null}
          <Button
            type="submit"
            size={compact ? "sm" : "default"}
            className={cn(
              "absolute inset-y-1.5 end-1.5 my-auto rounded-xl",
              compact ? "h-7 px-2.5" : "h-11 px-5",
            )}
          >
            {t("searchButton")}
            <ArrowRight className="size-3.5 rtl:rotate-180" />
          </Button>
        </div>
      </form>

      {open && (value.trim().length >= 2 || options.length > 0) ? (
        <div
          id="word-suggestions"
          role="listbox"
          className="absolute inset-x-0 top-[calc(100%+8px)] z-40 overflow-hidden rounded-2xl border border-border bg-surface p-1.5 shadow-float"
        >
          {loading && options.length === 0 ? (
            <div className="flex items-center gap-2 px-3 py-2.5 text-xs text-muted">
              <Loader2 className="size-3.5 animate-spin" />
              {t("searching")}
            </div>
          ) : options.length === 0 ? (
            <div className="px-3 py-2.5 text-xs text-muted">{t("suggestions")}</div>
          ) : (
            options.map((word, index) => (
              <button
                key={word}
                type="button"
                role="option"
                aria-selected={index === activeIndex}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => go(word)}
                className={cn(
                  "flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-start text-sm transition-colors",
                  index === activeIndex ? "bg-accent text-foreground" : "text-muted hover:bg-accent/60",
                )}
              >
                <span className="truncate">{word}</span>
                <Search className="size-3.5 shrink-0 opacity-50" />
              </button>
            ))
          )}
          <p className="border-t border-border/70 px-3 pb-1 pt-2 text-[10px] text-muted">
            {t("searchHint")}
          </p>
        </div>
      ) : null}
    </div>
  );
}
