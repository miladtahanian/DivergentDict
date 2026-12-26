"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { AuthShell } from "@/components/auth/auth-shell";
import { RegisterForm } from "@/components/auth/register-form";
import { useAuthSession } from "@/components/providers/auth-session-provider";

export default function RegisterPage() {
  const t = useTranslations("auth");
  const router = useRouter();
  const { user } = useAuthSession();

  useEffect(() => {
    if (user) router.replace("/dashboard/");
  }, [user, router]);

  return (
    <AuthShell
      title={t("registerTitle")}
      subtitle={t("registerSubtitle")}
      footer={
        <>
          {t("haveAccount")}{" "}
          <Link href="/login" className="font-medium text-primary hover:underline">
            {t("signInInstead")}
          </Link>
        </>
      }
    >
      <RegisterForm />
    </AuthShell>
  );
}
