import { beforeEach, expect, it, vi } from 'vitest';

import { toast } from '@/components/ui/toaster';
import { fail } from '@/lib/contracts/result';
import type { Failure } from '@/lib/contracts/result';

import { reportFailure } from './report-failure';

vi.mock('@/components/ui/toaster', () => ({
  toast: { error: vi.fn() },
}));

const copy = { noun: 'move contacts', gone: 'Gone.' };
const error = (code: Parameters<typeof fail>[0], message = 'Server words.') => {
  const r = fail(code, message);
  if (r.ok) throw new Error('unreachable');
  return r.error satisfies Failure;
};
const expired = vi.fn();
const retry = vi.fn();

beforeEach(() => vi.clearAllMocks());

it('sends an expired session to sign in without a toast', () => {
  reportFailure(error('unauthorized'), copy, expired, retry);
  expect(expired).toHaveBeenCalledOnce();
  expect(toast.error).not.toHaveBeenCalled();
});

it('names the missing permission', () => {
  reportFailure(error('forbidden'), copy, expired, retry);
  expect(toast.error).toHaveBeenCalledWith(
    "You don't have permission to move contacts.",
  );
});

it('uses the screen’s own words for a missing contact', () => {
  reportFailure(error('not_found'), copy, expired, retry);
  expect(toast.error).toHaveBeenCalledWith('Gone.');
});

it('offers a retry with the server message, or the screen’s own', () => {
  reportFailure(error('server'), copy, expired, retry);
  expect(toast.error).toHaveBeenLastCalledWith(
    'Server words.',
    expect.objectContaining({
      action: expect.objectContaining({ label: 'Retry', onClick: retry }),
    }),
  );
  reportFailure(
    error('server'),
    { ...copy, failed: 'Move failed. Retry.' },
    expired,
    retry,
  );
  expect(toast.error).toHaveBeenLastCalledWith(
    'Move failed. Retry.',
    expect.anything(),
  );
});
