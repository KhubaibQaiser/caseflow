'use client';

import {
  useActionState,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { useRouter } from 'next/navigation';

import { clearReturn, hasReturn } from '@/lib/auth/return-marker';
import { SignInSchema } from '@/lib/contracts/auth';
import { zodFieldErrors, type Result } from '@/lib/contracts/result';

import { safeNext } from '../safe-next';

const subscribe = () => () => {};
const browserTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
const BACK_TIMEOUT_MS = 1000;

/** The sign-in form's state: validation, the rate-limit lock, focus, and where to go once signed in. */
export function useLoginForm(
  action: (prev: Result<null> | null, data: FormData) => Promise<Result<null>>,
  reason: 'expired' | undefined,
  next: string | undefined,
) {
  const [state, formAction, pending] = useActionState(action, null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [clientErrors, setClientErrors] = useState<Record<string, string>>({});
  // The failed result whose lock has run out; compared by identity so a new result re-locks.
  const [unlocked, setUnlocked] = useState<unknown>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  // '' on the server and during hydration, the browser zone after.
  const tz = useSyncExternalStore(subscribe, browserTimeZone, () => '');

  // Adjust state while rendering (not in an effect): a lock empties the password.
  const [seen, setSeen] = useState(state);
  if (state !== seen) {
    setSeen(state);
    if (state && !state.ok && state.error.code === 'rate_limited')
      setPassword('');
  }

  const error = state && !state.ok ? state.error : null;
  const locked =
    error?.code === 'rate_limited' && state !== unlocked && !!error.retryAfter;
  const fieldErrors = {
    ...(error?.code === 'validation' ? error.fieldErrors : undefined),
    ...clientErrors,
  };
  const banner =
    error && error.code !== 'validation' && state !== unlocked ? error : null;

  const retryAfter = error?.retryAfter;
  useEffect(() => {
    if (!retryAfter) return;
    const t = setTimeout(() => setUnlocked(state), retryAfter * 1000);
    return () => clearTimeout(t);
  }, [state, retryAfter]);

  useEffect(() => emailRef.current?.focus(), []);

  // Back only when the form that expired marked its draft entry. The marker is read once
  // and cleared on every load, so an abandoned one can't send a later sign-in Back.
  const goBack = useRef(false);
  useEffect(() => {
    goBack.current ||= reason === 'expired' && hasReturn(next);
    clearReturn();
  }, [reason, next]);
  const router = useRouter();
  const signedIn = state?.ok === true;
  useEffect(() => {
    if (!signedIn) return;
    const target = safeNext(next) ?? '/contacts';
    if (!goBack.current) return router.replace(target);
    window.history.back();
    // Back found nothing to return to (new tab, duplicated tab): go to next instead.
    const t = setTimeout(() => {
      if (window.location.pathname === '/login') router.replace(target);
    }, BACK_TIMEOUT_MS);
    return () => clearTimeout(t);
  }, [signedIn, next, router]);

  // Put focus where the next action is: the password after a wrong one, the email after a lock.
  useEffect(() => {
    if (!error || error.code === 'validation') return;
    (error.code === 'rate_limited' ? emailRef : passwordRef).current?.focus();
  }, [error]);

  const clearError = (field: string) =>
    setClientErrors((prev) => {
      const next = { ...prev };
      delete next[field];
      return next;
    });

  function submit(formData: FormData) {
    // Read the submitted values: autofill may not fire onChange, so state can lag.
    const values = {
      email: String(formData.get('email') ?? ''),
      password: String(formData.get('password') ?? ''),
    };
    setEmail(values.email);
    setPassword(values.password);
    const parsed = SignInSchema.safeParse(values);
    if (!parsed.success) {
      const errors = zodFieldErrors(parsed.error);
      setClientErrors(errors);
      (errors.email ? emailRef : passwordRef).current?.focus();
      return;
    }
    setClientErrors({});
    if (goBack.current) formData.set('back', '1');
    formAction(formData);
  }

  return {
    pending,
    email,
    setEmail,
    password,
    setPassword,
    emailRef,
    passwordRef,
    tz,
    fieldErrors,
    banner,
    locked,
    clearError,
    submit,
  };
}
