import { Outlet } from 'react-router-dom';
import { AnalyticsPageTracker } from '@/app/components/AnalyticsPageTracker';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';

export function PublicLayout() {
  return (
    <div className="flex min-h-[100svh] flex-col bg-paper text-ink">
      <AnalyticsPageTracker />
      <SiteHeader />
      <main className="flex-1">
        <Outlet />
      </main>
      <SiteFooter />
    </div>
  );
}
