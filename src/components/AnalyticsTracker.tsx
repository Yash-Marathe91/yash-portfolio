"use client";

import { useEffect } from "react";
import { trackEvent, AnalyticsEventType } from "@/lib/analytics";

export default function AnalyticsTracker() {
  useEffect(() => {
    try {
      const key = "portfolio_visit_logged";
      if (!sessionStorage.getItem(key)) {
        sessionStorage.setItem(key, "1");
        trackEvent("page_view", window.location.pathname);
      }
    } catch {
      trackEvent("page_view", "/");
    }

    const handleClick = (e: MouseEvent) => {
      const target = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-track-type]");
      if (!target) return;
      const eventType = target.dataset.trackType as AnalyticsEventType | undefined;
      const eventTarget = target.dataset.trackTarget;
      if (eventType) {
        trackEvent(eventType, eventTarget);
      }
    };

    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, []);

  return null;
}
