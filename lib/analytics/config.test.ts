import { afterEach, describe, expect, it, vi } from 'vitest';

import { analyticsConfig, INGEST_PATH } from './config';

afterEach(() => vi.unstubAllEnvs());

describe('analyticsConfig', () => {
  it('is null with no token', () => {
    vi.stubEnv('NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN', '');
    expect(analyticsConfig()).toBeNull();
  });

  it('returns the EU hosts with the proxy path as apiHost', () => {
    vi.stubEnv('NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN', 'phc_test');
    expect(analyticsConfig()).toEqual({
      token: 'phc_test',
      apiHost: INGEST_PATH,
      uiHost: 'https://eu.posthog.com',
    });
  });
});
