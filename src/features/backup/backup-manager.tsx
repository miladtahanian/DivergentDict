"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import {
  AlertTriangle,
  Download,
  FileJson,
  FileSpreadsheet,
  HardDriveDownload,
  Loader2,
  RotateCcw,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { useSession } from "@/components/providers/session-provider";
import {
  backupFilename,
  createBackup,
  importBackup,
  markBackupCreated,
  readBackupFile,
  vocabularyToCsv,
} from "@/features/backup/api";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Badge, Card, CardContent, CardHeader, CardTitle, Progress } from "@/components/ui/card";
import { BackupValidationError } from "@/lib/validation/backup";
import { formatDateTime, formatNumber } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import { useLocale } from "next-intl";
import type { BackupMode, ImportSummary } from "@/types/domain";
import { cn } from "@/lib/utils";

function downloadFile(content: string, filename: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function BackupManager() {
  const t = useTranslations("backup");
  const common = useTranslations("common");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const queryClient = useQueryClient();
  const { userId, profile, settings, setSettings } = useSession();

  const [exporting, setExporting] = useState<"json" | "csv" | null>(null);
  const [importing, setImporting] = useState(false);
  const [mode, setMode] = useState<BackupMode>("merge");
  const [fileName, setFileName] = useState("");
  const [rawBackup, setRawBackup] = useState<unknown>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [summary, setSummary] = useState<ImportSummary | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const runExport = async () => {
    setExporting("json");
    try {
      const result = await createBackup(userId, profile, "all");
      if (result.total === 0 && !result.file.data.settings) {
        toast.error(t("noData"));
        return;
      }
      downloadFile(
        JSON.stringify(result.file, null, 2),
        backupFilename("backup", "json"),
        "application/json",
      );
      const now = await markBackupCreated(userId);
      setSettings({ ...settings, last_backup_at: now });
      toast.success(t("exportSuccess"));
    } catch {
      toast.error(common("error"));
    } finally {
      setExporting(null);
    }
  };

  const runCsvExport = async () => {
    setExporting("csv");
    try {
      const result = await createBackup(userId, profile, "vocabulary");
      if (result.file.data.vocabulary.length === 0) {
        toast.error(t("noData"));
        return;
      }
      downloadFile(
        vocabularyToCsv(result.file.data.vocabulary),
        backupFilename("vocabulary", "csv"),
        "text/csv;charset=utf-8",
      );
      toast.success(t("exportSuccess"));
    } catch {
      toast.error(common("error"));
    } finally {
      setExporting(null);
    }
  };

  const pickFile = async (file: File | undefined) => {
    if (!file) return;
    setSummary(null);
    try {
      const raw = await readBackupFile(file);
      setRawBackup(raw);
      setFileName(file.name);
    } catch (error) {
      if (error instanceof BackupValidationError) {
        toast.error(
          error.code === "invalid_json" ? t("invalidJsonDesc") : t("invalidFile"),
        );
      } else {
        toast.error(t("invalidFile"));
      }
    }
  };

  const confirmImport = async () => {
    if (!rawBackup) return;
    setImporting(true);
    try {
      const result = await importBackup(userId, profile, rawBackup, mode);
      setSummary(result.summary);
      setConfirmOpen(false);
      setRawBackup(null);
      setFileName("");
      if (inputRef.current) inputRef.current.value = "";
      toast.success(
        mode === "replace" ? t("replaceSuccess") : t("mergeSuccess"),
      );
      await queryClient.invalidateQueries();
      router.refresh();
    } catch (error) {
      if (error instanceof BackupValidationError) {
        toast.error(
          error.code === "unsupported_version"
            ? t("unsupportedVersion")
            : error.code === "empty"
              ? t("emptyBackup")
              : t("invalidBackup"),
        );
      } else {
        toast.error(t("importError"));
      }
    } finally {
      setImporting(false);
    }
  };

  const importedTotal = summary
    ? Object.values(summary.imported).reduce((sum, value) => sum + (value ?? 0), 0)
    : 0;

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <HardDriveDownload className="size-4 text-primary" />
              {t("exportAll")}
            </CardTitle>
            <p className="text-xs leading-5 text-muted">{t("desc")}</p>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={() => void runExport()} disabled={exporting !== null}>
                {exporting === "json" ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <FileJson className="size-4" />
                )}
                {t("createBackup")}
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => void runCsvExport()}
                disabled={exporting !== null}
              >
                {exporting === "csv" ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <FileSpreadsheet className="size-4" />
                )}
                {t("exportCsv")}
              </Button>
            </div>
            <p className="text-[11px] leading-5 text-muted">
              {settings.last_backup_at
                ? t("lastExport", {
                    date: formatDateTime(settings.last_backup_at, locale),
                  })
                : t("neverExported")}
            </p>
            <div className="flex items-start gap-2 rounded-xl border border-warning/25 bg-warning/[0.07] p-3 text-[11px] leading-5 text-warning">
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
              {t("sensitiveNote")}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Upload className="size-4 text-primary" />
              {t("import")}
            </CardTitle>
            <p className="text-xs leading-5 text-muted">{t("importDesc")}</p>
          </CardHeader>
          <CardContent className="space-y-3">
            <Field label={t("fileLabel")} htmlFor="backup-file">
              <div className="flex items-center gap-2">
                <Input
                  id="backup-file"
                  ref={inputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={(event) => void pickFile(event.target.files?.[0])}
                  className="file:me-3 file:rounded-lg file:border-0 file:bg-primary/10 file:px-2.5 file:py-1 file:text-xs file:font-medium file:text-primary"
                />
              </div>
            </Field>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { value: "merge", label: t("merge"), desc: t("mergeDesc") },
                  { value: "replace", label: t("replace"), desc: t("replaceDesc") },
                ] as { value: BackupMode; label: string; desc: string }[]
              ).map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setMode(option.value)}
                  className={cn(
                    "rounded-xl border px-3 py-2 text-start transition-colors",
                    mode === option.value
                      ? "border-primary bg-primary/[0.06]"
                      : "border-border bg-background hover:bg-accent/60",
                  )}
                >
                  <span className="block text-xs font-semibold">{option.label}</span>
                  <span className="mt-0.5 block text-[10px] leading-4 text-muted">
                    {option.desc}
                  </span>
                </button>
              ))}
            </div>
            {mode === "replace" ? (
              <div className="flex items-start gap-2 rounded-xl border border-danger/25 bg-danger/[0.06] p-3 text-[11px] leading-5 text-danger">
                <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
                {t("replaceWarning")}
              </div>
            ) : null}
            <Button
              className="w-full"
              size="sm"
              disabled={!rawBackup || importing}
              onClick={() => setConfirmOpen(true)}
            >
              {importing ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
              {fileName ? t("backupFileReady", { name: fileName }) : t("import")}
            </Button>
          </CardContent>
        </Card>
      </div>

      {summary ? (
        <Card className="border-success/25">
          <CardContent className="space-y-3 p-4">
            <p className="flex items-center gap-2 text-sm font-medium">
              <ShieldCheck className="size-4 text-success" />
              {t("importSummary")}
            </p>
            <div className="grid gap-2 sm:grid-cols-3">
              <div className="rounded-xl border border-border bg-background p-3">
                <p className="text-[10px] text-muted">{t("imported")}</p>
                <p className="mt-1 text-lg font-semibold tabular-nums">
                  {formatNumber(importedTotal, locale)}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-background p-3">
                <p className="text-[10px] text-muted">{t("skipped")}</p>
                <p className="mt-1 text-lg font-semibold tabular-nums">
                  {formatNumber(summary.skipped, locale)}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-background p-3">
                <p className="text-[10px] text-muted">{t("failed")}</p>
                <p className="mt-1 text-lg font-semibold tabular-nums">
                  {formatNumber(summary.failed, locale)}
                </p>
              </div>
            </div>
            <Progress value={100} />
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(summary.imported)
                .filter(([, value]) => (value ?? 0) > 0)
                .map(([key, value]) => (
                  <Badge key={key} variant="secondary">
                    {key}: {formatNumber(value ?? 0, locale)}
                  </Badge>
                ))}
            </div>
          </CardContent>
        </Card>
      ) : null}

      <div className="flex items-start gap-2 rounded-xl border border-border bg-background p-3 text-[11px] leading-5 text-muted">
        <RotateCcw className="mt-0.5 size-3.5 shrink-0 text-primary" />
        {t("cloudNote")}
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={mode === "replace" ? t("confirmReplace") : t("confirmMerge")}
        description={mode === "replace" ? t("replaceWarning") : t("mergeDesc")}
        confirmLabel={mode === "replace" ? t("replace") : t("merge")}
        onConfirm={() => void confirmImport()}
        loading={importing}
      />
    </div>
  );
}
