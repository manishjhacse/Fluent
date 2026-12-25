import { useEffect } from 'react';

// Use the server's time so a device with an incorrect clock still refreshes on expiry.
export function useInterviewExpiry(sessions, serverNow, refresh) {
  useEffect(() => {
    const deadlines = sessions?.filter(s => s.status === 'active' && s.expiresAt)
      .map(s => Date.parse(s.expiresAt)).filter(Number.isFinite);
    if (!deadlines?.length || !serverNow) return;
    const timeout = setTimeout(refresh, Math.max(500, Math.min(...deadlines) - serverNow + 250));
    window.addEventListener('focus', refresh);
    return () => {
      clearTimeout(timeout);
      window.removeEventListener('focus', refresh);
    };
  }, [sessions, serverNow, refresh]);
}
