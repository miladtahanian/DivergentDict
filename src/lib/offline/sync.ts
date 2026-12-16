"use client";

import type { QueryClient } from "@tanstack/react-query";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { isNetworkError } from "@/lib/utils";
import { enqueueOperation, listQueuedOperations, removeOperation } from "./queue";
import type { SyncTable } from "./db";

const PRIMARY_KEYS: Record<SyncTable, string> = {
  profiles: "id",
  user_settings: "user_id",
  vocabulary: "id",
  collections: "id",
  collection_words: "id",
  flashcards: "id",
  review_records: "id",
  quiz_sessions: "id",
  quiz_answers: "id",
  learning_activity: "id",
  reading_documents: "id",
  writing_documents: "id",
};

export interface PersistResult {
  queued: boolean;
}

/**
 * Upsert a row. If the network is unavailable, the operation is queued in
 * IndexedDB and replayed later. Server-side validation errors are rethrown so
 * the UI can explain what happened.
 */
export async function persistRow<T extends object>(
  userId: string,
  table: SyncTable,
  row: T,
): Promise<PersistResult> {
  const payload: Record<string, unknown> =
    table === "profiles"
      ? { ...row, id: userId }
      : { ...row, user_id: userId };

  try {
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase
      .from(table)
      .upsert(payload, { onConflict: PRIMARY_KEYS[table] });

    if (error) throw error;
    return { queued: false };
  } catch (error) {
    if (isNetworkError(error)) {
      await enqueueOperation({
        userId,
        table,
        op: "upsert",
        rowId: String(payload[PRIMARY_KEYS[table]]),
        payload,
      });
      return { queued: true };
    }
    throw error;
  }
}

export async function deleteRow(
  userId: string,
  table: SyncTable,
  rowId: string,
): Promise<PersistResult> {
  try {
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase
      .from(table)
      .delete()
      .eq(PRIMARY_KEYS[table], rowId)
      .eq("user_id", userId);

    if (error) throw error;
    return { queued: false };
  } catch (error) {
    if (isNetworkError(error)) {
      await enqueueOperation({
        userId,
        table,
        op: "delete",
        rowId,
        payload: null,
      });
      return { queued: true };
    }
    throw error;
  }
}

export interface FlushResult {
  synced: number;
  conflicts: number;
  failed: number;
  offline: boolean;
}

/**
 * Replay queued offline operations. Rows are only overwritten when the queued
 * copy is at least as new as the cloud row (compared on updated_at).
 */
export async function flushQueue(
  userId: string,
  queryClient?: QueryClient,
): Promise<FlushResult> {
  const result: FlushResult = { synced: 0, conflicts: 0, failed: 0, offline: false };
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return { ...result, offline: true };
  }

  let operations;
  try {
    operations = await listQueuedOperations(userId);
  } catch {
    return result;
  }

  if (operations.length === 0) return result;

  const supabase = getSupabaseBrowserClient();
  const batch = operations.slice(0, 100);

  for (const op of batch) {
    try {
      if (op.op === "upsert" && op.payload) {
        const payload: Record<string, unknown> =
          op.table === "profiles"
            ? { ...op.payload, id: userId }
            : { ...op.payload, user_id: userId };
        const pk = PRIMARY_KEYS[op.table];
        const hasUpdatedAt = typeof payload.updated_at === "string";

        if (hasUpdatedAt) {
          const { data, error } = await supabase
            .from(op.table)
            .select("updated_at")
            .eq(pk, op.rowId)
            .eq("user_id", userId)
            .maybeSingle<{ updated_at: string }>();

          if (error) throw error;

          if (
            data?.updated_at &&
            new Date(data.updated_at).getTime() > new Date(String(payload.updated_at)).getTime()
          ) {
            await removeOperation(op.id);
            result.conflicts += 1;
            continue;
          }
        }

        const { error } = await supabase.from(op.table).upsert(payload, { onConflict: pk });
        if (error) throw error;
      } else if (op.op === "delete") {
        const { error } = await supabase
          .from(op.table)
          .delete()
          .eq(PRIMARY_KEYS[op.table], op.rowId)
          .eq(op.table === "profiles" ? "id" : "user_id", userId);
        if (error) throw error;
      }

      await removeOperation(op.id);
      result.synced += 1;
    } catch (error) {
      if (isNetworkError(error)) {
        result.offline = true;
        break;
      }
      await removeOperation(op.id);
      result.failed += 1;
    }
  }

  if (result.synced > 0) {
    await queryClient?.invalidateQueries();
  }

  return result;
}
