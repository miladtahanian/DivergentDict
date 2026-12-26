"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTranslations } from "next-intl";
import { Loader2, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { signOut, updatePassword } from "@/lib/auth";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { authErrorKey } from "@/lib/auth-error-message";

const schema = z
  .object({ password: z.string().min(8), confirmPassword: z.string().min(8) })
  .refine((values) => values.password === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "mismatch",
  });

type FormValues = z.infer<typeof schema>;

export function ResetPasswordForm() {
  const t = useTranslations();
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [hasSession, setHasSession] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const supabase = getSupabaseBrowserClient();
        const { data } = await supabase.auth.getSession();
        if (active) setHasSession(Boolean(data.session));
      } catch {
        if (active) setHasSession(false);
      } finally {
        if (active) setChecking(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const onSubmit = async (values: FormValues) => {
    setFormError(null);
    try {
      await updatePassword(values.password);
      await signOut();
      toast.success(t("auth.passwordUpdated"));
      router.replace("/login/");
    } catch (error) {
      setFormError(t(authErrorKey(error) as never));
    }
  };

  if (checking) {
    return (
      <div className="flex flex-col items-center gap-3 py-10 text-sm text-muted">
        <Loader2 className="size-5 animate-spin" />
        {t("common.loading")}
      </div>
    );
  }

  if (!hasSession) {
    return (
      <div className="space-y-5 text-center">
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-warning/10 text-warning">
          <ShieldAlert className="size-7" />
        </div>
        <div className="space-y-2">
          <h2 className="text-lg font-semibold">{t("auth.invalidLink")}</h2>
          <p className="text-sm leading-6 text-muted">{t("auth.invalidLinkDesc")}</p>
        </div>
        <Button asChild className="w-full">
          <Link href="/forgot-password">{t("auth.requestNewLink")}</Link>
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <Field
        label={t("auth.newPassword")}
        htmlFor="password"
        hint={t("auth.passwordHint")}
        error={errors.password ? t("auth.passwordTooShort") : undefined}
      >
        <Input
          id="password"
          type="password"
          autoComplete="new-password"
          {...register("password")}
        />
      </Field>

      <Field
        label={t("auth.confirmPassword")}
        htmlFor="confirmPassword"
        error={errors.confirmPassword ? t("auth.passwordMismatch") : undefined}
      >
        <Input
          id="confirmPassword"
          type="password"
          autoComplete="new-password"
          {...register("confirmPassword")}
        />
      </Field>

      {formError ? (
        <p role="alert" className="rounded-xl bg-danger/10 px-3 py-2 text-xs text-danger">
          {formError}
        </p>
      ) : null}

      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? <Loader2 className="size-4 animate-spin" /> : null}
        {isSubmitting ? t("auth.updating") : t("auth.updatePassword")}
      </Button>
    </form>
  );
}
