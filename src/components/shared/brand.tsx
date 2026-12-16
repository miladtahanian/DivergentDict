import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden
      className={cn("size-9", className)}
    >
      <defs>
        <linearGradient id="brand-gradient" x1="4" y1="2" x2="36" y2="38" gradientUnits="userSpaceOnUse">
          <stop stopColor="#6558E8" />
          <stop offset="1" stopColor="#A99BFF" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="12" fill="url(#brand-gradient)" />
      <path
        d="M12 29L20 13L28 29"
        stroke="white"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M15.7 22.5H24.3" stroke="white" strokeOpacity="0.55" strokeWidth="2" strokeLinecap="round" />
      <circle cx="20" cy="9.5" r="1.9" fill="white" />
    </svg>
  );
}

export function BrandWordmark({
  className,
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <BrandMark />
      {!compact ? (
        <div className="leading-none">
          <span className="block text-[15px] font-semibold tracking-[0.2em] text-foreground">
            DIVERGENT
          </span>
          <span className="mt-1 block text-[9px] font-medium uppercase tracking-[0.22em] text-muted">
            Think beyond words
          </span>
        </div>
      ) : null}
    </div>
  );
}
