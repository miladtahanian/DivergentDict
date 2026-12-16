"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "@/components/providers/session-provider";
import { cachedQuery, qk } from "@/lib/api/query";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { deleteRow, persistRow } from "@/lib/offline/sync";
import { recordActivity } from "@/features/learning/api";
import type { ReadingDocument, WritingDocument } from "@/types/domain";

export async function fetchReadingDocuments(userId: string): Promise<ReadingDocument[]> {
  return cachedQuery(userId, "reading", async () => {
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase
      .from("reading_documents")
      .select("*")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false })
      .limit(300);
    if (error) throw new Error(error.message);
    return (data ?? []) as ReadingDocument[];
  });
}

export function useReadingDocuments() {
  const { userId } = useSession();
  return useQuery({
    queryKey: qk.reading(userId),
    queryFn: () => fetchReadingDocuments(userId),
    staleTime: 30_000,
  });
}

export function useSaveReadingDocument() {
  const { userId } = useSession();
  const queryClient = useQueryClient();
  const key = qk.reading(userId);

  return useMutation({
    mutationFn: async ({ row, isNew }: { row: ReadingDocument; isNew: boolean }) => {
      const result = await persistRow(userId, "reading_documents", row);
      if (isNew) await recordActivity(userId, "reading", 1, 0);
      return { ...result, row };
    },
    onSuccess: ({ row }) => {
      queryClient.setQueryData<ReadingDocument[]>(key, (old = []) => {
        const exists = old.some((item) => item.id === row.id);
        return exists ? old.map((item) => (item.id === row.id ? row : item)) : [row, ...old];
      });
      void queryClient.invalidateQueries({ queryKey: qk.learning(userId) });
    },
  });
}

export function useDeleteReadingDocument() {
  const { userId } = useSession();
  const queryClient = useQueryClient();
  const key = qk.reading(userId);

  return useMutation({
    mutationFn: async (id: string) => {
      const result = await deleteRow(userId, "reading_documents", id);
      return { ...result, id };
    },
    onSuccess: (_, id) => {
      queryClient.setQueryData<ReadingDocument[]>(key, (old = []) =>
        old.filter((item) => item.id !== id),
      );
    },
  });
}

export async function fetchWritingDocuments(userId: string): Promise<WritingDocument[]> {
  return cachedQuery(userId, "writing", async () => {
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase
      .from("writing_documents")
      .select("*")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false })
      .limit(300);
    if (error) throw new Error(error.message);
    return (data ?? []) as WritingDocument[];
  });
}

export function useWritingDocuments() {
  const { userId } = useSession();
  return useQuery({
    queryKey: qk.writing(userId),
    queryFn: () => fetchWritingDocuments(userId),
    staleTime: 30_000,
  });
}

export function useSaveWritingDocument() {
  const { userId } = useSession();
  const queryClient = useQueryClient();
  const key = qk.writing(userId);

  return useMutation({
    mutationFn: async ({ row, isNew }: { row: WritingDocument; isNew: boolean }) => {
      const result = await persistRow(userId, "writing_documents", row);
      if (isNew) await recordActivity(userId, "writing", 1, 0);
      return { ...result, row };
    },
    onSuccess: ({ row }) => {
      queryClient.setQueryData<WritingDocument[]>(key, (old = []) => {
        const exists = old.some((item) => item.id === row.id);
        return exists ? old.map((item) => (item.id === row.id ? row : item)) : [row, ...old];
      });
      void queryClient.invalidateQueries({ queryKey: qk.learning(userId) });
    },
  });
}

export function useDeleteWritingDocument() {
  const { userId } = useSession();
  const queryClient = useQueryClient();
  const key = qk.writing(userId);

  return useMutation({
    mutationFn: async (id: string) => {
      const result = await deleteRow(userId, "writing_documents", id);
      return { ...result, id };
    },
    onSuccess: (_, id) => {
      queryClient.setQueryData<WritingDocument[]>(key, (old = []) =>
        old.filter((item) => item.id !== id),
      );
    },
  });
}
