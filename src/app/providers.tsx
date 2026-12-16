"use client";

import { useEffect, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider, useTheme } from "next-themes";
import { Toaster } from "sonner";
import { useLocale } from "next-intl";

function ServiceWorkerRegistrar() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;

    const register = () => {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Offline support is progressive; registration failure is non-fatal.
      });
    };

    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });

    return () => window.removeEventListener("load", register);
  }, []);

  return null;
}

function ThemedToaster() {
  const { resolvedTheme } = useTheme();
  const locale = useLocale();

  return (
    <Toaster
      theme={resolvedTheme === "dark" ? "dark" : "light"}
      position={locale === "fa" ? "bottom-left" : "bottom-right"}
      dir={locale === "fa" ? "rtl" : "ltr"}
      closeButton
      richColors
      toastOptions={{
        classNames: {
          toast:
            "!rounded-2xl !border-border !bg-surface !text-foreground !shadow-float",
          description: "!text-muted",
        },
      }}
    />
  );
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            gcTime: 30 * 60_000,
            retry: 1,
            refetchOnWindowFocus: false,
          },
          mutations: { retry: 0 },
        },
      }),
  );

  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
      storageKey="divergent-theme"
    >
      <QueryClientProvider client={queryClient}>
        <ServiceWorkerRegistrar />
        {children}
        <ThemedToaster />
      </QueryClientProvider>
    </ThemeProvider>
  );
}
