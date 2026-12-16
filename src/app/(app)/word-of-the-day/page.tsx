import { Suspense } from "react";
import WordOfTheDayView from "./word-of-the-day-view";
import { Skeleton } from "@/components/ui/card";

export default function WordOfTheDayPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-96" />
        </div>
      }
    >
      <WordOfTheDayView />
    </Suspense>
  );
}
