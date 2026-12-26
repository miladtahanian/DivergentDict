"use client";

import { Suspense, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { withBasePath } from "@/lib/base-path";
import { safeNextPath } from "@/lib/auth-redirect";

function CallbackHandler() {
  const searchParams = useSearchParams();

  useEffect(() => {
    let active = true;

    const run = async () => {
      const code = searchParams.get("code");
      const next = safeNextPath(searchParams.get("next"));

      if (code && isSupabaseConfigured()) {
        try {
          const supabase = getSupabaseBrowserClient();
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (!error && active) {
            window.location.replace(withBasePath(next));
            return;
          }
        } catch {
          // Fall through to the error redirect.
        }
      }

      if (active) window.location.replace(withBasePath("/login/?error=callback"));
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

export default function AuthCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-background">
          <Loader2 className="size-6 animate-spin text-primary" />
        </div>
      }
    >
      <CallbackHandler />
    </Suspense>
  );
}
