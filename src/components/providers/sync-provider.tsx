"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import { liveQuery } from "dexie";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { useSession } from "@/components/providers/session-provider";
import { useOnlineStatus } from "@/hooks/use-online-status";
import { countQueuedOperations } from "@/lib/offline/cache";
import { flushQueue } from "@/lib/offline/sync";

interface SyncContextValue {
  online: boolean;
  pending: number;
  syncing: boolean;
  syncNow: () => Promise<void>;
}

const SyncContext = createContext<SyncContextValue | null>(null);

export function SyncProvider({ children }: { children: React.ReactNode }) {
  const { userId } = useSession();
  const queryClient = useQueryClient();
  const online = useOnlineStatus();
  const t = useTranslations();
  const [pending, setPending] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const flushing = useRef(false);
  const wasOnline = useRef(online);

  useEffect(() => {
    const subscription = liveQuery(() => countQueuedOperations(userId)).subscribe({
      next: (value) => setPending(value),
      error: () => setPending(0),
    });
    return () => subscription.unsubscribe();
  }, [userId]);

  const syncNow = useCallback(async () => {
    if (flushing.current || !navigator.onLine) return;
    flushing.current = true;
    setSyncing(true);
    try {
      const result = await flushQueue(userId, queryClient);
      if (result.synced > 0) toast.success(t("notifications.syncComplete"));
      if (result.conflicts > 0) toast.warning(t("notifications.syncConflict"));
      if (result.failed > 0) toast.error(t("errors.saveFailed"));
      if (result.offline) setPending(await countQueuedOperations(userId));
    } catch {
      // The queue remains intact for the next attempt.
    } finally {
      flushing.current = false;
      setSyncing(false);
    }
  }, [userId, queryClient, t]);

  useEffect(() => {
    if (online) void syncNow();
  }, [online, syncNow]);

  useEffect(() => {
    if (wasOnline.current === online) return;
    wasOnline.current = online;
    if (!online) toast.info(t("notifications.offlineMode"));
    else toast.success(t("notifications.onlineMode"));
  }, [online, t]);

  return (
    <SyncContext.Provider value={{ online, pending, syncing, syncNow }}>
      {children}
    </SyncContext.Provider>
  );
}

export function useSyncStatus(): SyncContextValue {
  const context = useContext(SyncContext);
  if (!context) throw new Error("useSyncStatus must be used inside SyncProvider");
  return context;
}
