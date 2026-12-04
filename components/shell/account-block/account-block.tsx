'use client';

import { Suspense, lazy } from 'react';

import { useLazyMenu } from '@/components/use-lazy-menu';

import { AccountTrigger } from './account-trigger';

export type SignOut = () => Promise<void>;

/** Radix menu + floating-ui load on first hover, focus or click; the stand-in trigger shows until then. */
const preloadAccountMenu = () => import('./account-menu');
const AccountMenu = lazy(() =>
  preloadAccountMenu().then((m) => ({ default: m.AccountMenu })),
);

/**
 * Sidebar footer: one menu trigger. From lg it is a "Name · Role" row; on the rail it is
 * a 32px initials avatar whose corner badge (shield or lock) carries the role by shape.
 */
export function AccountBlock({ signOut }: { signOut: SignOut }) {
  const { wantOpen, preload, request } = useLazyMenu(preloadAccountMenu);
  return (
    <div className="border-line mt-auto border-t pt-3 max-lg:flex max-lg:justify-center">
      <Suspense
        fallback={
          <AccountTrigger
            onPointerEnter={preload}
            onFocus={preload}
            onClick={request}
          />
        }
      >
        <AccountMenu signOut={signOut} defaultOpen={wantOpen} />
      </Suspense>
    </div>
  );
}
