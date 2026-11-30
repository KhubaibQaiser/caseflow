import { describe, expect, it } from 'vitest';

import { asStatus } from './enums';

describe('asStatus', () => {
  it('accepts only a status', () => {
    expect(asStatus('closed')).toBe('closed');
    expect(asStatus('board')).toBeNull();
    expect(asStatus(undefined)).toBeNull();
    expect(asStatus(3)).toBeNull();
  });
});
