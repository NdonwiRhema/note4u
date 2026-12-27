import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { logFirebaseAnalyticsEvent } from '@/lib/firebase/client';

export function AnalyticsPageTracker() {
  const location = useLocation();

  useEffect(() => {
    void logFirebaseAnalyticsEvent('page_view', {
      page_path: location.pathname,
      page_location: `${window.location.origin}${location.pathname}`,
    });
  }, [location.pathname]);

  return null;
}
