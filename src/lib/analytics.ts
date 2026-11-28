export type AnalyticsEventType =
  | 'page_view'
  | 'project_open'
  | 'project_demo'
  | 'project_code'
  | 'resume_download'
  | 'social_click';

export function trackEvent(eventType: AnalyticsEventType, target?: string) {
  if (typeof window === 'undefined') return;
  const deviceType = window.innerWidth < 768 ? 'mobile' : 'desktop';
  const payload = JSON.stringify({
    event_type: eventType,
    target: target || null,
    device_type: deviceType,
  });

  try {
    if (navigator.sendBeacon) {
      const blob = new Blob([payload], { type: 'application/json' });
      navigator.sendBeacon('/api/analytics', blob);
    } else {
      fetch('/api/analytics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
        keepalive: true,
      }).catch(() => {});
    }
  } catch {
    // Ignore tracking errors silently
  }
}
