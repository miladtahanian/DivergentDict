"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTranslations } from "next-intl";
import { Loader2, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { sendPasswordReset } from "@/lib/auth";
import { authCallbackUrl } from "@/lib/auth-redirect";
import { toast } from "sonner";

const schema = z.object({ email: z.string().email() });
type FormValues = z.infer<typeof schema>;

export function ForgotPasswordForm() {
  const t = useTranslations();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { email: "" } });

  const onSubmit = async (values: FormValues) => {
    setFormError(null);
    try {
      await sendPasswordReset(
        values.email.trim(),
        authCallbackUrl("/reset-password/"),
      );
      toast.success(t("notifications.passwordEmailSent"));
      setSentTo(values.email.trim());
    } catch {
      setFormError(t("errors.generic"));
    }
  };

  if (sentTo) {
    return (
      <div className="space-y-5 text-center">
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <MailCheck className="size-7" />
        </div>
        <div>
          <h2 className="text-lg font-semibold">{t("auth.resetSentTitle")}</h2>
          <p className="mt-2 text-sm leading-6 text-muted">
            {t("auth.resetSentDesc", { email: sentTo })}
          </p>
        </div>
        <Button asChild variant="secondary" className="w-full">
          <Link href="/login">{t("auth.backToSignIn")}</Link>
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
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
          className="force-ltr"
          placeholder="you@example.com"
          {...register("email")}
        />
      </Field>

      {formError ? (
        <p role="alert" className="rounded-xl bg-danger/10 px-3 py-2 text-xs text-danger">
          {formError}
        </p>
      ) : null}

      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? <Loader2 className="size-4 animate-spin" /> : null}
        {isSubmitting ? t("auth.sending") : t("auth.sendReset")}
      </Button>
    </form>
  );
}
