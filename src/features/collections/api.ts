"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "@/components/providers/session-provider";
import { cachedQuery, qk } from "@/lib/api/query";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { deleteRow, persistRow } from "@/lib/offline/sync";
import type { Collection, CollectionWord } from "@/types/domain";

export interface CollectionsSnapshot {
  collections: Collection[];
  links: CollectionWord[];
}

export async function fetchCollections(userId: string): Promise<CollectionsSnapshot> {
  return cachedQuery(userId, "collections", async () => {
    const supabase = getSupabaseBrowserClient();
    const [collectionsResult, linksResult] = await Promise.all([
      supabase
        .from("collections")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false }),
      supabase.from("collection_words").select("*").eq("user_id", userId),
    ]);

    if (collectionsResult.error) throw new Error(collectionsResult.error.message);
    if (linksResult.error) throw new Error(linksResult.error.message);

    return {
      collections: (collectionsResult.data ?? []) as Collection[],
      links: (linksResult.data ?? []) as CollectionWord[],
    };
  });
}

export function useCollections() {
  const { userId } = useSession();
  return useQuery({
    queryKey: qk.collections(userId),
    queryFn: () => fetchCollections(userId),
    staleTime: 30_000,
  });
}

export function useSaveCollection() {
  const { userId } = useSession();
  const queryClient = useQueryClient();
  const key = qk.collections(userId);

  return useMutation({
    mutationFn: async (row: Collection) => {
      const result = await persistRow(userId, "collections", row);
      return { ...result, row };
    },
    onSuccess: ({ row }) => {
      queryClient.setQueryData<CollectionsSnapshot>(key, (old) => {
        const collections = old?.collections ?? [];
        const exists = collections.some((item) => item.id === row.id);
        return {
          collections: exists
            ? collections.map((item) => (item.id === row.id ? row : item))
            : [row, ...collections],
          links: old?.links ?? [],
        };
      });
    },
  });
}

export function useDeleteCollection() {
  const { userId } = useSession();
  const queryClient = useQueryClient();
  const key = qk.collections(userId);

  return useMutation({
    mutationFn: async (id: string) => {
      const result = await deleteRow(userId, "collections", id);
      return { ...result, id };
    },
    onSuccess: (_, id) => {
      queryClient.setQueryData<CollectionsSnapshot>(key, (old) => ({
        collections: (old?.collections ?? []).filter((item) => item.id !== id),
        links: (old?.links ?? []).filter((link) => link.collection_id !== id),
      }));
    },
  });
}

export function useAddCollectionWord() {
  const { userId } = useSession();
  const queryClient = useQueryClient();
  const key = qk.collections(userId);

  return useMutation({
    mutationFn: async (link: CollectionWord) => {
      const result = await persistRow(userId, "collection_words", link);
      return { ...result, link };
    },
    onSuccess: ({ link }, variables) => {
      queryClient.setQueryData<CollectionsSnapshot>(key, (old) => ({
        collections: old?.collections ?? [],
        links: [...(old?.links ?? []), { ...link, ...variables }],
      }));
    },
  });
}

export function useRemoveCollectionWord() {
  const { userId } = useSession();
  const queryClient = useQueryClient();
  const key = qk.collections(userId);

  return useMutation({
    mutationFn: async (link: CollectionWord) => {
      const result = await deleteRow(userId, "collection_words", link.id);
      return { ...result, link };
    },
    onSuccess: (_, link) => {
      queryClient.setQueryData<CollectionsSnapshot>(key, (old) => ({
        collections: old?.collections ?? [],
        links: (old?.links ?? []).filter((item) => item.id !== link.id),
      }));
    },
  });
}
