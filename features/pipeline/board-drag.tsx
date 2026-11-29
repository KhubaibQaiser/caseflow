import type { Draggable } from '@dnd-kit/dom';
import { DragDropProvider, DragOverlay } from '@dnd-kit/react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';

import type { ContactRow } from '@/lib/contracts/contact';
import type { Status } from '@/lib/contracts/enums';
import type { Result } from '@/lib/contracts/result';

import { DragEnabled } from './drag-enabled';
import { PipelineCard } from './pipeline-card';
import { useBoardDrag } from './use-board-drag';
import type { CardData } from './use-board-drag';

/** The board grid with drag and drop between its columns, and the lifted copy of a dragged card. */
export function BoardDrag({
  canMove,
  onMove,
  className,
  children,
}: {
  canMove: boolean;
  onMove(id: string, to: Status): Promise<Result<ContactRow>>;
  className?: string;
  children: ReactNode;
}) {
  const { enabled, grid, dropAnimation, providerProps } = useBoardDrag({
    canMove,
    onMove,
  });
  return (
    <DragEnabled value={enabled}>
      <DragDropProvider<CardData> {...providerProps}>
        <div ref={grid} className={className}>
          {children}
        </div>
        {enabled &&
          // In body, clear of the columns' overflow and stacking (dnd-kit #1649). Inert: a picture of the card, not a second one.
          createPortal(
            // Hidden unless dnd-kit is placing it: it strips the copy's position a moment before React removes the
            // copy, which would otherwise draw it for a frame as a plain block at the end of the page.
            <DragOverlay
              dropAnimation={dropAnimation}
              className="not-data-dnd-dragging:hidden"
            >
              {(source: Draggable<CardData>) => (
                <ul
                  inert
                  data-drag-copy
                  className="shadow-lifted [&>li]:border-lead-border m-0 list-none rounded-lg p-0"
                >
                  <PipelineCard row={source.data.row} onMove={onMove} />
                </ul>
              )}
            </DragOverlay>,
            document.body,
          )}
      </DragDropProvider>
    </DragEnabled>
  );
}
