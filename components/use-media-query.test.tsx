import { act, renderHook } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { stubMedia } from '@/tests/stub-media';

import { useMediaQuery } from './use-media-query';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('useMedia', () => {
  it('follows matchMedia changes', () => {
    let matches = false;
    let onChange = () => {};
    vi.stubGlobal('matchMedia', () => ({
      get matches() {
        return matches;
      },
      addEventListener: (_: string, l: () => void) => {
        onChange = l;
      },
      removeEventListener: () => {},
    }));
    const { result } = renderHook(() =>
      useMediaQuery('(min-width: 48rem)', false),
    );
    expect(result.current).toBe(false);
    act(() => {
      matches = true;
      onChange();
    });
    expect(result.current).toBe(true);
  });

  it('renders the server value on the server, whatever the browser says', () => {
    stubMedia(true);
    const Probe = ({ server }: { server: boolean }) => (
      <>{String(useMediaQuery('(min-width: 48rem)', server))}</>
    );
    expect(renderToString(<Probe server={false} />)).toBe('false');
    expect(renderToString(<Probe server />)).toBe('true');
  });
});
