import { Outlet } from 'react-router-dom';
import { SiteHeader } from '@/components/layout/SiteHeader';

export function WorkspaceLayout() {
  return (
    <div className="flex min-h-[100svh] flex-col bg-paper text-ink">
      <SiteHeader minimal />
      <main className="flex-1 safe-pb">
        <Outlet />
      </main>
    </div>
  );
}
