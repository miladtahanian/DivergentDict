"use client";

import { Suspense, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import type { EmailOtpType } from "@supabase/supabase-js";
import { Loader2 } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { withBasePath } from "@/lib/base-path";
import { safeNextPath } from "@/lib/auth-redirect";

function ConfirmHandler() {
  const searchParams = useSearchParams();

  useEffect(() => {
    let active = true;

    const run = async () => {
      const tokenHash = searchParams.get("token_hash");
      const type = searchParams.get("type") as EmailOtpType | null;
      const next = safeNextPath(searchParams.get("next"));

      if (tokenHash && type && isSupabaseConfigured()) {
        try {
          const supabase = getSupabaseBrowserClient();
          const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
          if (!error && active) {
            window.location.replace(withBasePath(next));
            return;
          }
        } catch {
          // Fall through to the error redirect.
        }
      }

      if (active) window.location.replace(withBasePath("/login/?error=confirmation"));
    };

    void run();
    return () => {
      active = false;
    };
  }, [searchParams]);

  return (
    <div className="flex min-h-dvh items-center justify-center bg-background">
      <Loader2 className="size-6 animate-spin text-primary" />
    </div>
  );
}

export default function AuthConfirmPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-background">
          <Loader2 className="size-6 animate-spin text-primary" />
        </div>
      }
    >
      <ConfirmHandler />
    </Suspense>
  );
}
