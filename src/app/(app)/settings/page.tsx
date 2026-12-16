import { Suspense } from "react";
import SettingsView from "./settings-view";
import { Skeleton } from "@/components/ui/card";

export default function SettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-11 w-full max-w-xl" />
          <Skeleton className="h-96" />
        </div>
      }
    >
      <SettingsView />
    </Suspense>
  );
}
