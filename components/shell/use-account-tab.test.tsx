import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useAccountTab } from './use-account-tab';

afterEach(() => vi.useRealTimers());

describe('useAccountTab', () => {
  it('returns focus to the tab after the sheet closes', () => {
    vi.useFakeTimers();
    const button = document.createElement('button');
    document.body.append(button);
    const { result } = renderHook(() => useAccountTab());
    result.current.tab.current = button;
    act(() => result.current.show());
    expect(result.current.open).toBe(true);
    act(() => result.current.hide());
    expect(button).not.toHaveFocus();
    act(() => vi.runAllTimers());
    expect(button).toHaveFocus();
    button.remove();
  });
});
