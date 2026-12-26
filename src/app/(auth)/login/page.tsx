"use client";

import { Suspense, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/login-form";
import { useAuthSession } from "@/components/providers/auth-session-provider";

export default function LoginPage() {
  const t = useTranslations("auth");
  const router = useRouter();
  const { user } = useAuthSession();

  useEffect(() => {
    if (user) router.replace("/dashboard/");
  }, [user, router]);

  return (
    <AuthShell
      title={t("loginTitle")}
      subtitle={t("loginSubtitle")}
      footer={
        <>
          {t("noAccount")}{" "}
          <Link href="/register" className="font-medium text-primary hover:underline">
            {t("createAccount")}
          </Link>
        </>
      }
    >
      <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-accent" />}>
        <LoginForm />
      </Suspense>
      <p className="mt-6 border-t border-border pt-4 text-center text-[11px] leading-5 text-muted">
        {t("authNotice")}
      </p>
    </AuthShell>
  );
}
