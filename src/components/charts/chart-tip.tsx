"use client";

import { useLocale } from "next-intl";
import type { TooltipContentProps } from "recharts";
import { formatNumber } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";

interface ChartTipProps {
  active?: boolean;
  label?: string | number;
  payload?: TooltipContentProps<number, string>["payload"];
  labelFormatter?: (label: string | number) => string;
  valueFormatter?: (value: number, name: string) => string;
}

export function ChartTip({
  active,
  label,
  payload,
  labelFormatter,
  valueFormatter,
}: ChartTipProps) {
  const locale = useLocale() as Locale;
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="rounded-xl border border-border bg-surface px-3 py-2 text-xs shadow-float">
      {label !== undefined ? (
        <p className="mb-1.5 font-medium text-muted">
          {labelFormatter ? labelFormatter(label) : label}
        </p>
      ) : null}
      <div className="space-y-1">
        {payload.map((entry, index) => {
          const value = typeof entry.value === "number" ? entry.value : Number(entry.value ?? 0);
          const name = String(entry.name ?? entry.dataKey ?? "");
          return (
            <div key={`${name}-${index}`} className="flex items-center gap-2">
              <span
                className="size-2 rounded-full"
                style={{ backgroundColor: entry.color ?? "hsl(var(--primary))" }}
              />
              <span className="text-muted">{name}</span>
              <span className="ms-auto font-semibold tabular-nums">
                {valueFormatter
                  ? valueFormatter(value, name)
                  : formatNumber(value, locale, { maximumFractionDigits: 0 })}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
