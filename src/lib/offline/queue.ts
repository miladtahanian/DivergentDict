"use client";

import { getLocalDb, type QueuedOperation } from "./db";

export async function enqueueOperation(
  operation: Omit<QueuedOperation, "id" | "createdAt">,
): Promise<void> {
  const db = getLocalDb();
  await db.queue.add({
    ...operation,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  });
}

export async function listQueuedOperations(userId: string): Promise<QueuedOperation[]> {
  return getLocalDb().queue.where("userId").equals(userId).sortBy("createdAt");
}

export async function removeOperation(id: string): Promise<void> {
  await getLocalDb().queue.delete(id);
}

export async function clearUserQueue(userId: string): Promise<void> {
  const db = getLocalDb();
  const ids = await db.queue.where("userId").equals(userId).primaryKeys();
  await db.queue.bulkDelete(ids);
}
