import React, { Suspense } from "react";
import { DailyTracker } from "@/components/DailyTracker";

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="h-32 rounded-2xl bg-white/60 dark:bg-[#0c211a]/60 animate-pulse" />
      }
    >
      <DailyTracker />
    </Suspense>
  );
}
