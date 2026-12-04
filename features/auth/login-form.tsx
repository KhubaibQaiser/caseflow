'use client';

import { useState } from 'react';
import Eye from 'lucide-react/icons/eye';
import EyeOff from 'lucide-react/icons/eye-off';
import Info from 'lucide-react/icons/info';

import { BrandMark } from '@/components/shell/brand-mark';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/form/field';
import { Input } from '@/components/form/input';
import { PageHeading } from '@/components/ui/page-heading';
import type { Result } from '@/lib/contracts/result';

import { LoginBanner } from './login-banner';
import { useLoginForm } from './use-login-form';

type LoginFormProps = {
  action: (prev: Result<null> | null, data: FormData) => Promise<Result<null>>;
  reason?: 'expired';
  next?: string;
};

export function LoginForm({ action, reason, next }: LoginFormProps) {
  const {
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
  } = useLoginForm(action, reason, next);
  const [reveal, setReveal] = useState(false);

  return (
    <div className="bg-surface border-line rounded-surface shadow-raised flex w-full max-w-sm flex-col gap-4 border p-5.5 sm:p-7">
      <BrandMark />
      <div className="-mt-0.5">
        <PageHeading
          focusOnMount={false}
          className="text-ink m-0 text-xl font-semibold tracking-tight"
        >
          Sign in
        </PageHeading>
        <p className="text-ink-2 text-13 m-0 mt-1">
          Client intake for the firm.
        </p>
      </div>
      {reason === 'expired' && !banner && !pending && (
        <LoginBanner tone="info">
          Your session ended. Sign in to pick up where you left off.
        </LoginBanner>
      )}
      {banner && !pending && (
        <LoginBanner tone="error">{banner.message}</LoginBanner>
      )}
      <form action={submit} noValidate className="flex flex-col gap-4">
        <input type="hidden" name="tz" value={tz} />
        {next && <input type="hidden" name="next" value={next} />}
        <Field id="email" label="Email" error={fieldErrors.email}>
          <Input
            ref={emailRef}
            name="email"
            type="email"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="name@firm.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              clearError('email');
            }}
          />
        </Field>
        <Field id="password" label="Password" error={fieldErrors.password}>
          <div className="relative">
            <Input
              ref={passwordRef}
              name="password"
              type={reveal ? 'text' : 'password'}
              autoComplete="current-password"
              className="pr-10"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                clearError('password');
              }}
            />
            <button
              type="button"
              aria-label="Show password"
              aria-pressed={reveal}
              onClick={() => setReveal((v) => !v)}
              className="text-ink-2 hover:text-ink rounded-ctl absolute top-1/2 right-1 grid size-7 -translate-y-1/2 cursor-pointer place-items-center"
            >
              {reveal ? (
                <EyeOff aria-hidden className="size-4" />
              ) : (
                <Eye aria-hidden className="size-4" />
              )}
            </button>
          </div>
        </Field>
        <Button
          type="submit"
          variant="primary"
          className="w-full"
          pending={pending}
          pendingLabel="Signing in…"
          disabled={locked}
        >
          Sign in
        </Button>
      </form>
      <p className="text-ink-2 border-line-soft m-0 flex items-start gap-1.5 border-t pt-3.5 text-xs">
        <Info aria-hidden className="mt-px size-3.5 shrink-0" />
        Access is by invitation. Ask your administrator for an account.
      </p>
    </div>
  );
}
