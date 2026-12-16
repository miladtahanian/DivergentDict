"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useOptionalSession, useSession } from "@/components/providers/session-provider";
import { GUEST_USER_ID } from "@/lib/guest";
import { cachedQuery, qk } from "@/lib/api/query";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { deleteRow, persistRow } from "@/lib/offline/sync";
import type { VocabularyWord } from "@/types/domain";

export async function fetchVocabulary(userId: string): Promise<VocabularyWord[]> {
  return cachedQuery(userId, "vocabulary", async () => {
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase
      .from("vocabulary")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(2000);

    if (error) throw new Error(error.message);
    return (data ?? []) as VocabularyWord[];
  });
}

export function useVocabulary(options?: { enabled?: boolean }) {
  const session = useOptionalSession();
  const userId = session?.userId ?? GUEST_USER_ID;
  return useQuery({
    queryKey: qk.vocabulary(userId),
    queryFn: () => fetchVocabulary(userId),
    enabled: Boolean(session) && (options?.enabled ?? true),
    staleTime: 20_000,
  });
}

export function useSaveVocabulary() {
  const { userId } = useSession();
  const queryClient = useQueryClient();
  const key = qk.vocabulary(userId);

  return useMutation({
    mutationFn: async (row: VocabularyWord) => {
      const result = await persistRow(userId, "vocabulary", row);
      return { ...result, row };
    },
    onMutate: async (row) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<VocabularyWord[]>(key);
      queryClient.setQueryData<VocabularyWord[]>(key, (old = []) => {
        const exists = old.some((item) => item.id === row.id);
        return exists
          ? old.map((item) => (item.id === row.id ? row : item))
          : [row, ...old];
      });
      return { previous };
    },
    onError: (_error, _row, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: qk.learning(userId) });
      void queryClient.invalidateQueries({ queryKey: qk.collections(userId) });
    },
  });
}

export function useDeleteVocabulary() {
  const { userId } = useSession();
  const queryClient = useQueryClient();
  const key = qk.vocabulary(userId);

  return useMutation({
    mutationFn: async (id: string) => {
      const result = await deleteRow(userId, "vocabulary", id);
      return { ...result, id };
    },
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<VocabularyWord[]>(key);
      queryClient.setQueryData<VocabularyWord[]>(key, (old = []) =>
        old.filter((item) => item.id !== id),
      );
      return { previous };
    },
    onError: (_error, _id, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: qk.learning(userId) });
      void queryClient.invalidateQueries({ queryKey: qk.collections(userId) });
    },
  });
}
