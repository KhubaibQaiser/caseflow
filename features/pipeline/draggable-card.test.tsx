import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { BoardDrag } from './board-drag';
import { DraggableCard } from './draggable-card';
import { pipelineRow } from './test-utils';

// dnd-kit's Accessibility plugin writes role, tabindex and aria-disabled onto whatever starts a drag, a frame later.
const frames = () =>
  new Promise<void>((done) =>
    requestAnimationFrame(() => requestAnimationFrame(() => done())),
  );
const screenIs = (wide: boolean) =>
  vi.stubGlobal('matchMedia', () => ({
    matches: wide,
    addEventListener() {},
    removeEventListener() {},
  }));

function board(canMove: boolean) {
  return render(
    <BoardDrag canMove={canMove} onMove={vi.fn()}>
      <ul>
        <DraggableCard row={pipelineRow('a', 'lead')} onMove={vi.fn()} />
      </ul>
    </BoardDrag>,
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('DraggableCard', () => {
  it.each([
    ['a Viewer', false, true],
    ['a narrow screen', true, false],
  ])('for %s the card stays a plain list item', async (_who, canMove, wide) => {
    screenIs(wide);
    board(canMove);
    await frames();
    const card = screen.getByRole('listitem');
    for (const attr of ['role', 'tabindex', 'aria-disabled', 'aria-pressed'])
      expect(card).not.toHaveAttribute(attr);
    expect(screen.queryByRole('button', { name: /^Drag / })).toBeNull();
  });

  it('where cards drag, the Drag button carries the drag semantics and the card stays a list item', async () => {
    screenIs(true);
    board(true);
    await frames();
    const card = screen.getByRole('listitem');
    for (const attr of ['role', 'tabindex', 'aria-disabled', 'aria-pressed'])
      expect(card).not.toHaveAttribute(attr);
    const drag = screen.getByRole('button', { name: 'Drag Person a' });
    expect(drag).toHaveAttribute('aria-describedby');
    expect(drag).toHaveAttribute('aria-pressed', 'false');
  });

  it('a card that stops dragging goes back to a plain list item', async () => {
    screenIs(true);
    const { rerender } = board(true);
    await frames();
    rerender(
      <BoardDrag canMove={false} onMove={vi.fn()}>
        <ul>
          <DraggableCard row={pipelineRow('a', 'lead')} onMove={vi.fn()} />
        </ul>
      </BoardDrag>,
    );
    await frames();
    const card = screen.getByRole('listitem');
    for (const attr of ['role', 'tabindex', 'aria-disabled', 'aria-pressed'])
      expect(card).not.toHaveAttribute(attr);
    expect(screen.queryByRole('button', { name: /^Drag / })).toBeNull();
  });
});
