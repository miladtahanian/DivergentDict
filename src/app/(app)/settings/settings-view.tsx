"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import {
  Bell,
  Camera,
  Database,
  KeyRound,
  Languages,
  Loader2,
  LogOut,
  Mail,
  Monitor,
  Moon,
  Palette,
  ShieldAlert,
  SlidersHorizontal,
  Sun,
  Trash2,
  User as UserIcon,
} from "lucide-react";
import { toast } from "sonner";
import { useSession } from "@/components/providers/session-provider";
import { deleteAccount, sendPasswordReset, signOut } from "@/lib/auth";
import {
  updateProfileAvatar,
  uploadAvatar,
  useUpdateProfile,
  useUpdateSettings,
} from "@/features/profile/api";
import { BackupManager } from "@/features/backup/backup-manager";
import { useAppLocale } from "@/components/providers/intl-provider";
import { withBasePath } from "@/lib/base-path";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Switch } from "@/components/ui/form";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  PageHeader,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { UserAvatar } from "@/components/ui/avatar";
import { LEARNING_LEVELS, MAX_DAILY_GOAL, SPEECH_RATES } from "@/lib/constants";
import { localeNames, type Locale } from "@/lib/i18n/config";
import { formatDateTime, formatNumber } from "@/lib/format";
import type { PronunciationAccent, ThemePreference } from "@/types/domain";
import { cn } from "@/lib/utils";

type TabValue = "profile" | "learning" | "appearance" | "data" | "account";

export default function SettingsView() {
  const t = useTranslations("settings");
  const common = useTranslations("common");
  const notifications = useTranslations("notifications");
  const errors = useTranslations("errors");
  const validation = useTranslations("validation");
  const levels = useTranslations("levels");
  const locale = useLocale() as Locale;
  const { setLocale } = useAppLocale();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { setTheme, resolvedTheme } = useTheme();
  const { profile, settings, email, userId } = useSession();
  const updateProfile = useUpdateProfile();
  const updateSettings = useUpdateSettings();
  const [localePending, startLocaleTransition] = useTransition();

  const initialTab = (searchParams.get("tab") as TabValue | null) ?? "profile";
  const [tab, setTab] = useState<TabValue>(
    ["profile", "learning", "appearance", "data", "account"].includes(initialTab)
      ? initialTab
      : "profile",
  );
  const [displayName, setDisplayName] = useState(profile.display_name);
  const [level, setLevel] = useState(profile.learning_level);
  const [dailyGoal, setDailyGoal] = useState(String(profile.daily_goal));
  const [accent, setAccent] = useState<PronunciationAccent>(profile.pronunciation_accent);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [deleteText, setDeleteText] = useState("");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDisplayName(profile.display_name);
    setLevel(profile.learning_level);
    setDailyGoal(String(profile.daily_goal));
    setAccent(profile.pronunciation_accent);
  }, [profile]);

  const changeTab = (value: string) => {
    const next = value as TabValue;
    setTab(next);
    router.replace(`/settings/?tab=${next}`, { scroll: false });
  };

  const saveProfile = async () => {
    const name = displayName.trim();
    if (!name) {
      toast.error(validation("required"));
      return;
    }
    const goal = Number(dailyGoal);
    if (!Number.isFinite(goal) || goal < 1 || goal > MAX_DAILY_GOAL) {
      toast.error(validation("dailyGoalRange"));
      return;
    }
    try {
      await updateProfile.mutateAsync({
        display_name: name.slice(0, 60),
        learning_level: level,
        daily_goal: Math.round(goal),
        pronunciation_accent: accent,
      });
      toast.success(t("savedProfile"));
    } catch {
      toast.error(errors("saveFailed"));
    }
  };

  const setPreference = async (patch: Parameters<typeof updateSettings.mutateAsync>[0]) => {
    try {
      await updateSettings.mutateAsync(patch);
    } catch {
      toast.error(errors("saveFailed"));
    }
  };

  const chooseTheme = (value: ThemePreference) => {
    setTheme(value);
    void setPreference({ theme: value });
  };

  const changeLanguage = (next: Locale) => {
    if (next === locale) return;
    startLocaleTransition(async () => {
      try {
        setLocale(next);
        await updateProfile.mutateAsync({ preferred_language: next });
        toast.success(notifications("languageUpdated"));
      } catch {
        toast.error(errors("saveFailed"));
      }
    });
  };

  const pickAvatar = async (file: File | undefined) => {
    if (!file) return;
    setAvatarBusy(true);
    try {
      const url = await uploadAvatar(userId, file);
      await updateProfileAvatar(userId, url);
      await updateProfile.mutateAsync({ avatar_url: url });
      toast.success(t("avatarUpdated"));
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      toast.error(
        message === "avatarSize"
          ? validation("avatarSize")
          : message === "avatarType"
            ? validation("avatarType")
            : t("uploadFailed"),
      );
    } finally {
      setAvatarBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const removeAvatar = async () => {
    setAvatarBusy(true);
    try {
      await updateProfileAvatar(userId, null);
      await updateProfile.mutateAsync({ avatar_url: null });
      toast.success(t("avatarUpdated"));
    } catch {
      toast.error(errors("saveFailed"));
    } finally {
      setAvatarBusy(false);
    }
  };

  const changePassword = async () => {
    try {
      await sendPasswordReset(email, `${window.location.origin}${withBasePath("/reset-password/")}`);
      toast.success(notifications("passwordEmailSent"));
    } catch {
      toast.error(errors("generic"));
    }
  };

  const doSignOut = async () => {
    try {
      await signOut();
      toast.success(notifications("signedOut"));
      router.push("/login/");
      router.refresh();
    } catch {
      toast.error(errors("generic"));
    }
  };

  const doDeleteAccount = async () => {
    setDeleting(true);
    try {
      await deleteAccount();
      toast.success(notifications("accountDeleted"));
      router.push("/");
      router.refresh();
    } catch {
      toast.error(errors("generic"));
    } finally {
      setDeleting(false);
    }
  };

  const enableNotifications = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      toast.error(t("notifyUnsupported"));
      return;
    }
    if (Notification.permission === "denied") {
      toast.error(t("notificationsBlocked"));
      return;
    }
    const permission =
      Notification.permission === "granted"
        ? "granted"
        : await Notification.requestPermission();
    if (permission === "granted") {
      await setPreference({ notifications_enabled: true });
      toast.success(t("notificationsEnabled"));
    } else {
      toast.error(t("notificationsBlocked"));
    }
  };

  const requestPersistence = async () => {
    try {
      if (navigator.storage?.persist) {
        const granted = await navigator.storage.persist();
        toast.success(granted ? t("persistenceGranted") : t("persistenceDenied"));
      } else {
        toast.error(t("notifyUnsupported"));
      }
    } catch {
      toast.error(t("persistenceDenied"));
    }
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <PageHeader title={t("title")} description={t("subtitle")} />

      <Tabs value={tab} onValueChange={changeTab}>
        <TabsList>
          <TabsTrigger value="profile">
            <UserIcon />
            {t("tabsProfile")}
          </TabsTrigger>
          <TabsTrigger value="learning">
            <SlidersHorizontal />
            {t("tabsLearning")}
          </TabsTrigger>
          <TabsTrigger value="appearance">
            <Palette />
            {t("tabsAppearance")}
          </TabsTrigger>
          <TabsTrigger value="data">
            <Database />
            {t("tabsData")}
          </TabsTrigger>
          <TabsTrigger value="account">
            <ShieldAlert />
            {t("tabsAccount")}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="profile">
          <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr]">
            <Card>
              <CardHeader>
                <CardTitle>{t("avatar")}</CardTitle>
                <CardDescription>{t("avatarHint")}</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col items-center gap-3">
                <UserAvatar name={profile.display_name} src={profile.avatar_url} size="xl" />
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  className="hidden"
                  onChange={(event) => void pickAvatar(event.target.files?.[0])}
                />
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => fileRef.current?.click()}
                    disabled={avatarBusy}
                  >
                    {avatarBusy ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Camera className="size-4" />
                    )}
                    {avatarBusy ? t("avatarUploading") : t("avatarUpload")}
                  </Button>
                  {profile.avatar_url ? (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-danger hover:bg-danger/10 hover:text-danger"
                      onClick={() => void removeAvatar()}
                      disabled={avatarBusy}
                    >
                      <Trash2 className="size-4" />
                      {t("avatarRemove")}
                    </Button>
                  ) : null}
                </div>
                <p className="text-center text-[11px] leading-5 text-muted">{t("emailLocked")}</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>{t("profileTitle")}</CardTitle>
                <CardDescription>{t("profileDesc")}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Field label={t("displayName")} htmlFor="display-name">
                  <Input
                    id="display-name"
                    value={displayName}
                    onChange={(event) => setDisplayName(event.target.value)}
                    maxLength={60}
                  />
                </Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label={t("level")} htmlFor="learning-level">
                    <Select
                      id="learning-level"
                      value={level}
                      onChange={(event) => setLevel(event.target.value as typeof level)}
                    >
                      {LEARNING_LEVELS.map((item) => (
                        <option key={item} value={item}>
                          {item} · {levels(item)}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label={t("dailyGoal")} htmlFor="daily-goal" hint={t("dailyGoalHint")}>
                    <Input
                      id="daily-goal"
                      type="number"
                      min={1}
                      max={MAX_DAILY_GOAL}
                      value={dailyGoal}
                      onChange={(event) => setDailyGoal(event.target.value)}
                    />
                  </Field>
                </div>
                <Field label={t("accent")} htmlFor="pronunciation-accent">
                  <Select
                    id="pronunciation-accent"
                    value={accent}
                    onChange={(event) => setAccent(event.target.value as PronunciationAccent)}
                  >
                    <option value="us">{t("american")}</option>
                    <option value="uk">{t("british")}</option>
                  </Select>
                </Field>
                <Button onClick={() => void saveProfile()} disabled={updateProfile.isPending}>
                  {updateProfile.isPending ? <Loader2 className="size-4 animate-spin" /> : null}
                  {t("saveProfile")}
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="learning">
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>{t("learningTitle")}</CardTitle>
                <CardDescription>{t("learningDesc")}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Field label={t("speechRate")} htmlFor="speech-rate">
                  <Select
                    id="speech-rate"
                    value={String(settings.speech_rate)}
                    onChange={(event) =>
                      void setPreference({ speech_rate: Number(event.target.value) })
                    }
                  >
                    {SPEECH_RATES.map((rate) => (
                      <option key={rate.value} value={rate.value}>
                        {t(rate.key.replace("settings.", "") as never)}
                      </option>
                    ))}
                  </Select>
                </Field>

                <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background px-3 py-2.5">
                  <div>
                    <p className="text-sm font-medium">{t("searchHistory")}</p>
                    <p className="mt-0.5 text-[11px] leading-5 text-muted">
                      {settings.search_history_enabled ? t("searchHistoryDesc") : t("searchHistoryOff")}
                    </p>
                  </div>
                  <Switch
                    checked={settings.search_history_enabled}
                    onCheckedChange={(checked) =>
                      void setPreference({ search_history_enabled: checked })
                    }
                    aria-label={t("searchHistory")}
                  />
                </div>

                <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background px-3 py-2.5">
                  <div>
                    <p className="text-sm font-medium">{t("notifications")}</p>
                    <p className="mt-0.5 text-[11px] leading-5 text-muted">
                      {t("notificationsDesc")}
                    </p>
                  </div>
                  <Switch
                    checked={settings.notifications_enabled}
                    onCheckedChange={(checked) => {
                      if (checked) void enableNotifications();
                      else void setPreference({ notifications_enabled: false });
                    }}
                    aria-label={t("notifications")}
                  />
                </div>
                <Button variant="secondary" size="sm" onClick={() => void enableNotifications()}>
                  <Bell className="size-4" />
                  {t("enableNotifications")}
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>{t("offlineTitle")}</CardTitle>
                <CardDescription>{t("offlineDesc")}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-start gap-2 rounded-xl border border-success/25 bg-success/[0.06] p-3 text-[11px] leading-5 text-success">
                  <Database className="mt-0.5 size-3.5 shrink-0" />
                  {t("offlineReady")}
                </div>
                <p className="text-xs leading-5 text-muted">{t("storageNote")}</p>
                <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background px-3 py-2.5">
                  <div>
                    <p className="text-sm font-medium">{t("storagePersist")}</p>
                    <p className="mt-0.5 text-[11px] leading-5 text-muted">
                      {t("persistenceDesc")}
                    </p>
                  </div>
                </div>
                <Button variant="secondary" size="sm" onClick={() => void requestPersistence()}>
                  {t("requestPersistence")}
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="appearance">
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>{t("themeLabel")}</CardTitle>
                <CardDescription>{t("appearanceDesc")}</CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-3 gap-2">
                {(
                  [
                    { value: "light", label: t("themeLight"), icon: Sun },
                    { value: "dark", label: t("themeDark"), icon: Moon },
                    { value: "system", label: t("themeSystem"), icon: Monitor },
                  ] as { value: ThemePreference; label: string; icon: typeof Sun }[]
                ).map((option) => {
                  const Icon = option.icon;
                  const active = settings.theme === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => chooseTheme(option.value)}
                      className={cn(
                        "flex flex-col items-center gap-2 rounded-2xl border px-3 py-4 text-xs font-medium transition-colors",
                        active
                          ? "border-primary bg-primary/[0.07] text-primary"
                          : "border-border bg-background text-muted hover:bg-accent/60",
                      )}
                      aria-pressed={active}
                    >
                      <Icon className="size-5" />
                      {option.label}
                    </button>
                  );
                })}
                <p className="col-span-3 text-[11px] text-muted">
                  {resolvedTheme === "dark" ? t("themeDark") : t("themeLight")}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>{t("languageLabel")}</CardTitle>
                <CardDescription>{t("languageDesc")}</CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-2">
                {(["fa", "en"] as Locale[]).map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => changeLanguage(item)}
                    disabled={localePending}
                    className={cn(
                      "flex flex-col items-start gap-1 rounded-2xl border px-4 py-3 text-start transition-colors",
                      locale === item
                        ? "border-primary bg-primary/[0.07]"
                        : "border-border bg-background hover:bg-accent/60",
                    )}
                    aria-pressed={locale === item}
                  >
                    <span className="flex items-center gap-2 text-sm font-semibold">
                      <Languages className="size-4" />
                      {localeNames[item]}
                    </span>
                    <span className="text-[11px] text-muted">
                      {item === "fa" ? "راست‌به‌چپ" : "Left to right"}
                    </span>
                  </button>
                ))}
                {localePending ? (
                  <p className="col-span-2 flex items-center gap-2 text-[11px] text-muted">
                    <Loader2 className="size-3 animate-spin" />
                    {common("pleaseWait")}
                  </p>
                ) : null}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="data">
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>{t("dataTitle")}</CardTitle>
                <CardDescription>{t("dataDesc")}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 text-xs leading-5 text-muted">
                <p>{t("storageNote")}</p>
                <p>{t("backupReminderDesc")}</p>
              </CardContent>
            </Card>
            <BackupManager />
          </div>
        </TabsContent>

        <TabsContent value="account">
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>{t("accountTitle")}</CardTitle>
                <CardDescription>{t("accountDesc")}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Field label={t("emailLabel")} htmlFor="account-email" hint={t("emailLocked")}>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute inset-y-0 start-3 my-auto size-4 text-muted" />
                    <Input id="account-email" value={email} readOnly className="ps-9" dir="ltr" />
                  </div>
                </Field>
                <div className="rounded-xl border border-border bg-background p-3">
                  <p className="text-sm font-medium">{t("passwordLabel")}</p>
                  <p className="mt-1 text-[11px] leading-5 text-muted">{t("passwordNote")}</p>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="mt-2"
                    onClick={() => void changePassword()}
                  >
                    <KeyRound className="size-4" />
                    {t("changePassword")}
                  </Button>
                </div>
                <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background p-3">
                  <div>
                    <p className="text-sm font-medium">{t("signOut")}</p>
                    <p className="mt-0.5 text-[11px] leading-5 text-muted">{t("signOutDesc")}</p>
                  </div>
                  <Button variant="secondary" size="sm" onClick={() => void doSignOut()}>
                    <LogOut className="size-4" />
                    {t("signOut")}
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card className="border-danger/25">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-danger">
                  <ShieldAlert className="size-4" />
                  {t("dangerZone")}
                </CardTitle>
                <CardDescription>{t("deleteAccountDesc")}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="rounded-xl border border-danger/20 bg-danger/[0.05] p-3 text-[11px] leading-5 text-danger">
                  {t("deleteAccountWarning")}
                </div>
                <Field label={t("deleteAccountConfirmLabel")} htmlFor="delete-confirm">
                  <Input
                    id="delete-confirm"
                    value={deleteText}
                    onChange={(event) => setDeleteText(event.target.value)}
                    placeholder="DELETE"
                    autoComplete="off"
                    dir="ltr"
                  />
                </Field>
                <Button
                  variant="destructive"
                  disabled={deleteText !== "DELETE"}
                  onClick={() => setDeleteOpen(true)}
                >
                  <Trash2 className="size-4" />
                  {t("deleteAccountButton")}
                </Button>
                <p className="text-[11px] leading-5 text-muted">{t("privacyDesc")}</p>
                <p className="text-[10px] text-muted">
                  {settings.last_backup_at
                    ? t("backupDesc")
                    : t("backupReminderDesc")}
                </p>
                <Badge variant="warning" className="gap-1">
                  {t("privacyTitle")}
                </Badge>
                {settings.last_backup_at ? (
                  <p className="text-[10px] text-muted">
                    {formatDateTime(settings.last_backup_at, locale)}
                  </p>
                ) : null}
                <p className="text-[10px] text-muted">
                  {common("total")}: {formatNumber(profile.daily_goal, locale)} {common("perDay")}
                </p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={t("deleteAccount")}
        description={t("deleteAccountWarning")}
        confirmLabel={t("deleteAccountButton")}
        onConfirm={() => void doDeleteAccount()}
        loading={deleting}
      />
    </div>
  );
}
