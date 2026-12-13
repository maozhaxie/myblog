"use client";

import { useEffect, useRef } from "react";

export function ViewTracker({ slug }: { slug: string }) {
  const reportedSlug = useRef<string | null>(null);

  useEffect(() => {
    function reportView() {
      if (reportedSlug.current === slug || document.visibilityState !== "visible") return;

      reportedSlug.current = slug;
      void fetch(`/api/posts/${encodeURIComponent(slug)}/view`, { method: "POST", keepalive: true }).catch(() => {
        // A statistics failure should never interrupt reading.
      });
    }

    function reportRestoration(event: PageTransitionEvent) {
      if (!event.persisted) return;

      reportedSlug.current = null;
      reportView();
    }

    reportView();
    document.addEventListener("visibilitychange", reportView);
    window.addEventListener("pageshow", reportRestoration);

    return () => {
      document.removeEventListener("visibilitychange", reportView);
      window.removeEventListener("pageshow", reportRestoration);
    };
  }, [slug]);

  return null;
}
