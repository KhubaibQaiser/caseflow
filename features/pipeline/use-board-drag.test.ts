import { Feedback } from '@dnd-kit/dom';
import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  WIDE_BOARD,
  asStatus,
  blocksDrag,
  columnPitch,
  dragId,
  dropStatus,
  useBoardDrag,
  useMedia,
} from './use-board-drag';
import { pipelineRow } from './test-utils';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('dropStatus', () => {
  it('moves only to another column, and never on cancel', () => {
    expect(dropStatus('lead', 'active', false)).toBe('active');
    expect(dropStatus('lead', 'lead', false)).toBeNull();
    expect(dropStatus('lead', null, false)).toBeNull();
    expect(dropStatus('lead', 'board', false)).toBeNull();
    expect(dropStatus('lead', 'active', true)).toBeNull();
  });
});

describe('asStatus', () => {
  it('accepts only a column id', () => {
    expect(asStatus('closed')).toBe('closed');
    expect(asStatus('board')).toBeNull();
    expect(asStatus(undefined)).toBeNull();
    expect(asStatus(3)).toBeNull();
  });
});

describe('blocksDrag', () => {
  it('lets the card link start a drag, but not the phone link or a button', () => {
    document.body.innerHTML = `<li>
      <a href="/contacts/a" data-card-link>Marisol Ortega</a>
      <p>Family · <a href="tel:+15125550148">(512) 555-0148</a></p>
      <button type="button">Move to… <svg></svg></button>
    </li>`;
    const [cardLink, phone] = document.querySelectorAll('a');
    expect(blocksDrag(cardLink ?? null)).toBe(false);
    expect(blocksDrag(document.querySelector('p'))).toBe(false);
    expect(blocksDrag(phone ?? null)).toBe(true);
    expect(blocksDrag(document.querySelector('svg'))).toBe(true);
    expect(blocksDrag(null)).toBe(false);
  });
});

describe('columnPitch', () => {
  it('is the distance between the first two columns', () => {
    expect(columnPitch([16, 330, 644])).toBe(314);
    expect(columnPitch([16])).toBe(0);
    expect(columnPitch([])).toBe(0);
  });
});

describe('dragId', () => {
  it('names the card in its column, so a moved card is a new draggable', () => {
    expect(dragId(pipelineRow('a', 'lead'))).toBe('lead:a');
    expect(dragId(pipelineRow('a', 'active'))).toBe('active:a');
  });
});

describe('useBoardDrag', () => {
  it('moves the contact the dropped card carries, whatever its drag id', () => {
    const onMove = vi.fn();
    const { result } = renderHook(() =>
      useBoardDrag({ canMove: true, onMove }),
    );
    type DragEnd = NonNullable<typeof result.current.providerProps.onDragEnd>;
    const event = {
      operation: {
        source: { id: 'lead:a', data: { row: pipelineRow('a', 'lead') } },
        target: { id: 'active' },
      },
      canceled: false,
    } as unknown as Parameters<DragEnd>[0];
    result.current.providerProps.onDragEnd?.(event, {
      plugins: [Object.create(Feedback.prototype)],
    } as unknown as Parameters<DragEnd>[1]);
    expect(onMove).toHaveBeenCalledExactlyOnceWith('a', 'active');
  });
});

describe('the drop animation', () => {
  // dnd-kit flies the copy back to the source card. After a move that card has left its column, and a removed
  // element measures 0 by 0 at the window's top-left corner, so the copy must not fly anywhere.
  function drop(target: string | null, canceled = false, reduced = false) {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: reduced && query.includes('reduced-motion'),
      addEventListener() {},
      removeEventListener() {},
    }));
    const { result } = renderHook(() =>
      useBoardDrag({ canMove: true, onMove: vi.fn() }),
    );
    type DragEnd = NonNullable<typeof result.current.providerProps.onDragEnd>;
    const feedback: Feedback = Object.create(Feedback.prototype);
    result.current.providerProps.onDragEnd?.(
      {
        operation: {
          source: { id: 'lead:a', data: { row: pipelineRow('a', 'lead') } },
          target: target === null ? null : { id: target },
        },
        canceled,
      } as unknown as Parameters<DragEnd>[0],
      { plugins: [feedback] } as unknown as Parameters<DragEnd>[1],
    );
    return { animation: feedback.dropAnimation, hook: result.current };
  }

  it('throws when dnd-kit has no Feedback plugin, not leaving the copy to fly to the corner', () => {
    const { result } = renderHook(() =>
      useBoardDrag({ canMove: true, onMove: vi.fn() }),
    );
    type DragEnd = NonNullable<typeof result.current.providerProps.onDragEnd>;
    expect(() =>
      result.current.providerProps.onDragEnd?.(
        {
          operation: {
            source: { id: 'lead:a', data: { row: pipelineRow('a', 'lead') } },
            target: { id: 'active' },
          },
          canceled: false,
        } as unknown as Parameters<DragEnd>[0],
        { plugins: [] } as unknown as Parameters<DragEnd>[1],
      ),
    ).toThrow(/Feedback plugin not found/);
  });

  it('is off after a move to another column', () => {
    expect(drop('active').animation).toBeNull();
  });

  it('flies the copy back in 150ms when the card stays', () => {
    const back = { duration: 150, easing: 'ease-out' };
    expect(drop('lead').animation).toEqual(back);
    expect(drop(null).animation).toEqual(back);
    expect(drop('active', true).animation).toEqual(back);
  });

  it('is off under reduced motion, and the overlay starts from the same setting', () => {
    expect(drop('lead', false, true).animation).toBeNull();
    expect(drop('lead', false, true).hook.dropAnimation).toBeNull();
    expect(drop('lead').hook.dropAnimation).toEqual({
      duration: 150,
      easing: 'ease-out',
    });
  });
});

describe('WIDE_BOARD', () => {
  it('is Tailwind\u2019s md breakpoint in rem, so it agrees with the CSS that lays the board out', () => {
    // A px query would disagree with `md:` for anyone whose browser default font size isn't 16px.
    expect(WIDE_BOARD).toBe('(min-width: 48rem)');
  });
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
    const { result } = renderHook(() => useMedia(WIDE_BOARD));
    expect(result.current).toBe(false);
    act(() => {
      matches = true;
      onChange();
    });
    expect(result.current).toBe(true);
  });
});
