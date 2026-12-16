"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "@/components/providers/session-provider";
import { cachedQuery, qk } from "@/lib/api/query";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { deleteRow, persistRow } from "@/lib/offline/sync";
import { recordActivity } from "@/features/learning/api";
import type { QuizAnswer, QuizSession } from "@/types/domain";

export async function fetchQuizAnswers(
  userId: string,
  sessionId: string,
): Promise<QuizAnswer[]> {
  return cachedQuery(userId, `quiz-answers:${sessionId}`, async () => {
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase
      .from("quiz_answers")
      .select("*")
      .eq("user_id", userId)
      .eq("session_id", sessionId)
      .order("created_at", { ascending: true });

    if (error) throw new Error(error.message);
    return (data ?? []) as QuizAnswer[];
  });
}

export function useQuizAnswers(sessionId: string | null) {
  const { userId } = useSession();
  return useQuery({
    queryKey: qk.quizAnswers(userId, sessionId ?? "none"),
    queryFn: () => fetchQuizAnswers(userId, sessionId ?? ""),
    enabled: Boolean(sessionId),
    staleTime: 60_000,
  });
}

export interface QuizSaveResult {
  session: QuizSession;
  answers: QuizAnswer[];
  queued: boolean;
}

export async function saveQuizResult(
  userId: string,
  session: QuizSession,
  answers: QuizAnswer[],
): Promise<QuizSaveResult> {
  let queued = false;

  const sessionResult = await persistRow(userId, "quiz_sessions", session);
  queued = queued || sessionResult.queued;

  for (const answer of answers) {
    const result = await persistRow(userId, "quiz_answers", answer);
    queued = queued || result.queued;
  }

  await recordActivity(
    userId,
    "quiz",
    session.question_count,
    session.duration_seconds,
  );

  return { session, answers, queued };
}

export function useSaveQuiz() {
  const { userId } = useSession();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ session, answers }: { session: QuizSession; answers: QuizAnswer[] }) =>
      saveQuizResult(userId, session, answers),
    onSuccess: ({ session }) => {
      void queryClient.invalidateQueries({ queryKey: qk.learning(userId) });
      void queryClient.invalidateQueries({ queryKey: qk.quizAnswers(userId, session.id) });
    },
  });
}

export function useDeleteQuizAnswerRows() {
  const { userId } = useSession();
  return useMutation({
    mutationFn: async (answerId: string) => deleteRow(userId, "quiz_answers", answerId),
  });
}
