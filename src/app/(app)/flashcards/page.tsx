import { Suspense } from "react";
import FlashcardsView from "./flashcards-view";
import { Skeleton } from "@/components/ui/card";

export default function FlashcardsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-96" />
        </div>
      }
    >
      <FlashcardsView />
    </Suspense>
  );
}
