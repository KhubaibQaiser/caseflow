'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useCallback } from 'react';

import { sessionExpired } from '@/lib/analytics/client';
import { expiredSignInUrl } from '@/lib/auth/sign-in-url';

/** Sends the user to sign in again; `next` is where they come back to, this page by default. */
export function useSessionExpired() {
  const router = useRouter();
  const pathname = usePathname();
  return useCallback(
    (next: string = pathname) => {
      sessionExpired();
      router.push(expiredSignInUrl(next));
    },
    [router, pathname],
  );
}
