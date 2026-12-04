import { redirect } from 'next/navigation';

import { MobileTopBar } from '@/components/shell/mobile-top-bar';
import { Sidebar } from '@/components/shell/sidebar';
import { ThemeToggle } from '@/components/shell/theme-toggle/theme-toggle';
import { TabBar } from '@/components/shell/tab-bar/tab-bar';
import { AnalyticsIdentity } from '@/components/shell/analytics-identity/analytics-identity';
import { TimezoneSync } from '@/components/shell/timezone-sync/timezone-sync';
import { NoAccessState } from '@/components/shell/no-access-state';
import { signOutAction as signOut } from '@/features/auth/actions';
import { expiredSignInUrl } from '@/lib/auth/sign-in-url';
import { PermissionsProvider } from '@/lib/auth/permissions-context';
import { getViewer, NoProfileError } from '@/lib/auth/viewer';

export default async function AppLayout({ children }: LayoutProps<'/'>) {
  let viewer;
  try {
    viewer = await getViewer();
  } catch (e) {
    // Never /login: the proxy would bounce a signed-in user straight back.
    if (e instanceof NoProfileError)
      return (
        <main id="main" tabIndex={-1} className="flex min-h-dvh flex-col">
          <NoAccessState signOut={signOut} />
        </main>
      );
    throw e;
  }
  // The proxy normally catches this first; this covers AUTH_ENFORCED=false and races.
  if (!viewer) redirect(expiredSignInUrl());
  return (
    <PermissionsProvider
      viewer={{
        displayName: viewer.displayName,
        role: viewer.role,
        permissions: viewer.permissions,
      }}
    >
      <TimezoneSync />
      <AnalyticsIdentity id={viewer.id} role={viewer.role} />
      <a
        href="#main"
        className="bg-surface text-ink border-line rounded-ctl shadow-raised fixed top-2 left-2 z-50 -translate-y-16 border px-3 py-2 text-sm font-semibold focus:translate-y-0"
      >
        Skip to content
      </a>
      <div className="flex min-h-dvh flex-col md:flex-row">
        <Sidebar signOut={signOut} />
        <div className="flex min-w-0 flex-1 flex-col">
          <MobileTopBar />
          <main
            id="main"
            tabIndex={-1}
            className="relative flex flex-1 flex-col px-4 pt-3.5 pb-4 outline-none md:px-6 md:pt-4.5"
          >
            {/* One button for every screen, fixed so it stays with the sticky header; page header rows reserve pe-17 for it. */}
            <div className="fixed end-6 top-4.5 z-25 max-md:hidden">
              <ThemeToggle />
            </div>
            {children}
          </main>
          <TabBar signOut={signOut} />
        </div>
      </div>
    </PermissionsProvider>
  );
}
