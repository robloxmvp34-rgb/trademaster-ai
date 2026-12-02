"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Skeleton } from "@/components/ui";
import { Overview } from "@/components/tracker/Overview";
import { TraderDetail } from "@/components/tracker/TraderDetail";

function TrackerRoute() {
  const id = useSearchParams().get("id");
  return id ? <TraderDetail key={id} id={id} /> : <Overview />;
}

export default function TrackerPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-20" />
          <Skeleton className="h-64" />
        </div>
      }
    >
      <TrackerRoute />
    </Suspense>
  );
}
