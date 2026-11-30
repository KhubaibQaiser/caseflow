'use server';

import { isIP } from 'node:net';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { SignInSchema } from '@/lib/contracts/auth';
import { fail, ok, zodFieldErrors, type Result } from '@/lib/contracts/result';
import { ONE_YEAR, TZ_COOKIE } from '@/lib/cookie';
import { resolveTimeZone } from '@/lib/dates/date-only';
import { logger } from '@/lib/logger';
import { createSignInClient } from '@/lib/supabase/admin';
import { createServerSupabase } from '@/lib/supabase/server';
import { safeNext } from './safe-next';

// supabase-js does not expose Retry-After, so a 429 always reports this default (seconds).
const DEFAULT_RETRY_SECONDS = 300;

export async function signInAction(
  _prev: Result<null> | null,
  formData: FormData,
): Promise<Result<null>> {
  const parsed = SignInSchema.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
  });
  if (!parsed.success)
    return fail('validation', 'Fix the highlighted fields.', {
      fieldErrors: zodFieldErrors(parsed.error),
    });

  // Only the proxy-set values count: Vercel's own header, then the rightmost
  // x-forwarded-for entry (the one the platform appended; leading ones are client-supplied).
  const h = await headers();
  const ip =
    [
      h.get('x-vercel-forwarded-for')?.trim(),
      h.get('x-forwarded-for')?.split(',').at(-1)?.trim(),
    ].find((c) => c && isIP(c)) ?? null;
  const { data, error } = await createSignInClient(ip).auth.signInWithPassword(
    parsed.data,
  );
  if (error || !data.session) {
    if (error?.code === 'invalid_credentials')
      return fail('invalid_credentials', 'Email or password is incorrect.');
    if (error?.status === 429) {
      const minutes = Math.max(1, Math.ceil(DEFAULT_RETRY_SECONDS / 60));
      return fail(
        'rate_limited',
        `Too many attempts. Try again in ${minutes} minutes.`,
        { retryAfter: DEFAULT_RETRY_SECONDS },
      );
    }
    // Code and status only: never the email.
    logger.error(
      'sign in',
      error
        ? (error.code ?? 'error without a code')
        : 'no error and no session',
      {
        status: error?.status,
      },
    );
    return fail('server', 'Could not sign in. Try again.');
  }

  const { error: sessionError } = await (
    await createServerSupabase()
  ).auth.setSession({
    access_token: data.session.access_token,
    refresh_token: data.session.refresh_token,
  });
  if (sessionError) {
    logger.error('store session', sessionError.code ?? 'unknown', {
      status: sessionError.status,
    });
    return fail('server', 'Could not sign in. Try again.');
  }

  const tz = formData.get('tz');
  (await cookies()).set(
    TZ_COOKIE,
    resolveTimeZone(typeof tz === 'string' ? tz : null),
    {
      path: '/',
      maxAge: ONE_YEAR,
      sameSite: 'lax',
    },
  );
  // After a session expiry the browser goes Back to the form and its saved draft.
  if (formData.get('back') === '1') return ok(null);
  redirect(safeNext(formData.get('next')) ?? '/contacts');
}

export async function signOutAction(): Promise<never> {
  // Local scope: reviewers share one account, so don't revoke everyone's session.
  await (await createServerSupabase()).auth.signOut({ scope: 'local' });
  redirect('/login');
}
