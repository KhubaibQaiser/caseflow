import { afterEach, describe, expect, it, vi } from 'vitest';

import { consoleSink, logger, setLogSink } from './logger';

afterEach(() => {
  setLogSink(consoleSink);
  vi.restoreAllMocks();
});

describe('logger', () => {
  it('writes errors to the console with the operation, context and cause', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const cause = new Error('boom');
    logger.error('move contact', cause, { id: 'c1', to: 'active' });
    expect(spy).toHaveBeenCalledExactlyOnceWith(
      '[caseflow] move contact failed',
      { id: 'c1', to: 'active' },
      cause,
    );
  });

  it('writes warnings to console.warn', () => {
    const spy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    logger.warn('preload menu', 'x');
    expect(spy).toHaveBeenCalledExactlyOnceWith(
      '[caseflow] preload menu failed',
      {},
      'x',
    );
  });

  it('sends both levels to a replacement sink', () => {
    const sink = { error: vi.fn(), warn: vi.fn() };
    setLogSink(sink);
    logger.error('a', 1, { k: true });
    logger.warn('b', 2);
    expect(sink.error).toHaveBeenCalledWith('a', 1, { k: true });
    expect(sink.warn).toHaveBeenCalledWith('b', 2, undefined);
  });
});
