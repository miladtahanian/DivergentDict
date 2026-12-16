import { Suspense } from "react";
import VocabularyView from "./vocabulary-view";
import { Skeleton } from "@/components/ui/card";

export default function VocabularyPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-96" />
        </div>
      }
    >
      <VocabularyView />
    </Suspense>
  );
}
