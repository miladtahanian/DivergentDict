"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTranslations } from "next-intl";
import { CheckCircle2, Loader2, MailCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { resendConfirmation, signUpWithPassword } from "@/lib/auth";
import { authErrorKey } from "@/lib/auth-error-message";

const schema = z
  .object({
    displayName: z.string().trim().min(1).max(60),
    email: z.string().email(),
    password: z.string().min(8),
    confirmPassword: z.string().min(8),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "mismatch",
  });

type FormValues = z.infer<typeof schema>;

export function RegisterForm() {
  const t = useTranslations();
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const [resent, setResent] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { displayName: "", email: "", password: "", confirmPassword: "" },
  });

  const onSubmit = async (values: FormValues) => {
    setFormError(null);
    try {
      const redirectTo = `${window.location.origin}/auth/callback?next=/dashboard`;
      const data = await signUpWithPassword({
        email: values.email.trim(),
        password: values.password,
        displayName: values.displayName.trim(),
        redirectTo,
      });

      if (data.session) {
        toast.success(t("common.success"));
        router.replace("/dashboard");
        router.refresh();
        return;
      }

      setPendingEmail(values.email.trim());
    } catch (error) {
      setFormError(t(authErrorKey(error) as never));
    }
  };

  const handleResend = async () => {
    if (!pendingEmail) return;
    setResending(true);
    setResent(false);
    try {
      await resendConfirmation(
        pendingEmail,
        `${window.location.origin}/auth/callback?next=/dashboard`,
      );
      setResent(true);
      toast.success(t("auth.emailResent"));
    } catch {
      toast.error(t("errors.generic"));
    } finally {
      setResending(false);
    }
  };

  if (pendingEmail) {
    return (
      <div className="space-y-5 text-center">
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <MailCheck className="size-7" />
        </div>
        <div>
          <h2 className="text-lg font-semibold">{t("auth.checkEmailTitle")}</h2>
          <p className="mt-2 text-sm leading-6 text-muted">
            {t("auth.checkEmailDesc", { email: pendingEmail })}
          </p>
        </div>
        <div className="space-y-3">
          <Button
            type="button"
            variant="secondary"
            className="w-full"
            onClick={handleResend}
            disabled={resending}
          >
            {resending ? <Loader2 className="size-4 animate-spin" /> : null}
            {resending ? t("auth.resending") : t("auth.resendEmail")}
          </Button>
          {resent ? (
            <p className="flex items-center justify-center gap-1.5 text-xs text-success">
              <CheckCircle2 className="size-3.5" />
              {t("auth.emailResent")}
            </p>
          ) : null}
          <Button asChild variant="ghost" className="w-full">
            <Link href="/login">{t("auth.backToSignIn")}</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <Field
        label={t("auth.displayName")}
        htmlFor="displayName"
        error={errors.displayName ? t("auth.nameRequired") : undefined}
      >
        <Input
          id="displayName"
          autoComplete="name"
          maxLength={60}
          placeholder="Milad"
          aria-invalid={Boolean(errors.displayName)}
          {...register("displayName")}
        />
      </Field>

      <Field
        label={t("common.email")}
        htmlFor="email"
        error={errors.email ? t("validation.email") : undefined}
      >
        <Input
          id="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="you@example.com"
          className="force-ltr"
          aria-invalid={Boolean(errors.email)}
          {...register("email")}
        />
      </Field>

      <Field
        label={t("common.password")}
        htmlFor="password"
        hint={t("auth.passwordHint")}
        error={errors.password ? t("auth.passwordTooShort") : undefined}
      >
        <Input
          id="password"
          type="password"
          autoComplete="new-password"
          aria-invalid={Boolean(errors.password)}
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
          aria-invalid={Boolean(errors.confirmPassword)}
          {...register("confirmPassword")}
        />
      </Field>

      {formError ? (
        <p role="alert" className="rounded-xl bg-danger/10 px-3 py-2 text-xs leading-5 text-danger">
          {formError}
        </p>
      ) : null}

      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? <Loader2 className="size-4 animate-spin" /> : null}
        {isSubmitting ? t("auth.creatingAccount") : t("auth.createAccountCta")}
      </Button>

      <p className="text-center text-[11px] leading-5 text-muted">{t("auth.emailConfirmNote")}</p>
    </form>
  );
}
