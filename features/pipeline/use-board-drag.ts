import { PointerActivationConstraints, PointerSensor } from '@dnd-kit/dom';
import type { DragDropProvider } from '@dnd-kit/react';
import { useSyncExternalStore } from 'react';
import type { ComponentProps } from 'react';

import type { ContactRow } from '@/lib/contracts/contact';
import { STATUSES } from '@/lib/contracts/enums';
import type { Status } from '@/lib/contracts/enums';
import type { Result } from '@/lib/contracts/result';

import type { PipelineRow } from './rows';

/** Cards drag from here up, where the board shows all three columns (ADR-0014). */
export const WIDE_BOARD = '(min-width: 768px)';
export const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

/** What a draggable card carries, so a drop and its announcements know the contact and where it came from. */
export type CardData = { row: PipelineRow };

/** A media query's live answer. The server can't know, so it says no and cards render undraggable until hydration. */
export function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (notify) => {
      const mq = window.matchMedia(query);
      mq.addEventListener('change', notify);
      return () => mq.removeEventListener('change', notify);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

export const asStatus = (id: string | number | null | undefined) =>
  STATUSES.find((s) => s === id) ?? null;

/** The column a drop moves the card to, or null when it changes nothing. */
export function dropStatus(
  from: Status,
  target: string | number | null | undefined,
  canceled: boolean,
): Status | null {
  const to = asStatus(target);
  return canceled || to === from ? null : to;
}

/**
 * dnd-kit won't start a drag on a link or button. A card's name link covers the whole card, so that one may;
 * the phone link and Move to… keep their own click.
 */
export function blocksDrag(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  const control = target.closest(
    'a[href], button, input, select, textarea, [contenteditable]',
  );
  return control !== null && !control.hasAttribute('data-card-link');
}

/** One keyboard step: the distance between the first two columns' left edges. */
export function columnPitch(lefts: number[]): number {
  const [first, second] = lefts;
  return first === undefined || second === undefined ? 0 : second - first;
}

type ProviderProps = ComponentProps<typeof DragDropProvider<CardData>>;

// A mouse or pen drags after 5px, so a click still opens the contact. Touch waits for a 250ms hold, so a swipe still scrolls.
const pointer = PointerSensor.configure({
  activationConstraints: (event) =>
    event.pointerType === 'touch'
      ? [new PointerActivationConstraints.Delay({ value: 250, tolerance: 5 })]
      : [new PointerActivationConstraints.Distance({ value: 5 })],
  preventActivation: (event) => blocksDrag(event.target),
});

/** Where cards drag and what a drop does: the same move as the Move menu (ADR-0014). */
export function useBoardDrag({
  canMove,
  onMove,
}: {
  canMove: boolean;
  onMove(id: string, to: Status): Promise<Result<ContactRow>>;
}): {
  enabled: boolean;
  reducedMotion: boolean;
  providerProps: Pick<ProviderProps, 'sensors' | 'onDragEnd'>;
} {
  const wide = useMedia(WIDE_BOARD);
  const reducedMotion = useMedia(REDUCED_MOTION);
  return {
    enabled: canMove && wide,
    reducedMotion,
    providerProps: {
      sensors: [pointer],
      onDragEnd: ({ operation: { source, target }, canceled }) => {
        if (!source) return;
        const to = dropStatus(source.data.row.status, target?.id, canceled);
        // The move reports its own failure (toast and rollback), as it does for the menu.
        if (to) void onMove(String(source.id), to);
      },
    },
  };
}
