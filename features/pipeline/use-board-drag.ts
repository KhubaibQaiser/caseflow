import {
  Accessibility,
  Feedback,
  KeyboardSensor,
  PointerActivationConstraints,
  PointerSensor,
} from '@dnd-kit/dom';
import type { DragDropProvider } from '@dnd-kit/react';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import type { ComponentProps, RefObject } from 'react';

import type { ContactRow } from '@/lib/contracts/contact';
import { STATUSES } from '@/lib/contracts/enums';
import type { Status } from '@/lib/contracts/enums';
import type { Result } from '@/lib/contracts/result';

import { DRAG_INSTRUCTIONS, dragAnnouncer } from './drag-announcements';
import type { PipelineRow } from './rows';

/**
 * Cards drag from here up, where the board shows all three columns (ADR-0014's 768px). It is Tailwind's `md`
 * in rem, like the CSS that lays the board out, so the two agree whatever the browser's default font size.
 */
export const WIDE_BOARD = '(min-width: 48rem)';
export const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

/** What a draggable card carries, so a drop and its announcements know the contact and where it came from. */
export type CardData = { row: PipelineRow };

/**
 * A card's id for dnd-kit, per column. After a keyboard drop dnd-kit focuses whatever is registered under the
 * dragged id. With the contact id alone that is the moved card's Drag button in its new column, a moment after
 * the board has sent focus to the next card. A moved card is a new draggable, so the board's focus stands.
 */
export const dragId = (row: PipelineRow) => `${row.status}:${row.id}`;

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

/** The copy flies back to its card's slot. One object, so the overlay never sees a new setting on a re-render. */
const DROP_BACK = { duration: 150, easing: 'ease-out' } as const;

// A mouse or pen drags after 5px, so a click still opens the contact. Touch waits for a 250ms hold, so a swipe still scrolls.
// The whole card stays the pointer target although the keyboard starts from the Drag button (the handle).
const pointer = PointerSensor.configure({
  activationConstraints: (event) =>
    event.pointerType === 'touch'
      ? [new PointerActivationConstraints.Delay({ value: 250, tolerance: 5 })]
      : [new PointerActivationConstraints.Distance({ value: 5 })],
  activatorElements: (source) => [source.element],
  preventActivation: (event) => blocksDrag(event.target),
});

// Plugin data is untyped in dnd-kit; a card's always carries its row.
const isCardData = (data: unknown): data is CardData =>
  typeof data === 'object' && data !== null && 'row' in data;
function rowOf(source: { data: unknown } | null | undefined) {
  const data = source?.data;
  return isCardData(data) ? data.row : null;
}

type Announcements = NonNullable<
  NonNullable<ConstructorParameters<typeof Accessibility>[1]>['announcements']
>;
// One board drags one card at a time, so one announcer serves every drag.
const say = dragAnnouncer();
const announcements: Announcements = {
  dragstart: ({ operation: { source } }) => {
    const row = rowOf(source);
    return row ? say.start(row.fullName, row.status) : undefined;
  },
  dragover: ({ operation: { source, target } }) => {
    const row = rowOf(source);
    return row
      ? say.over(row.fullName, row.status, asStatus(target?.id))
      : undefined;
  },
  dragend: ({ operation: { source, target }, canceled }) => {
    const row = rowOf(source);
    return row
      ? say.end(row.fullName, row.status, asStatus(target?.id), canceled)
      : undefined;
  },
};
const accessibility = Accessibility.configure({
  announcements,
  screenReaderInstructions: { draggable: DRAG_INSTRUCTIONS },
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
  /** The grid the columns sit in; one Left or Right arrow moves a card by its column pitch. */
  grid: RefObject<HTMLDivElement | null>;
  /** The overlay's drop animation: the 150ms fly-back, or none under reduced motion. */
  dropAnimation: typeof DROP_BACK | null;
  providerProps: Pick<ProviderProps, 'sensors' | 'plugins' | 'onDragEnd'>;
} {
  const wide = useMedia(WIDE_BOARD);
  const reducedMotion = useMedia(REDUCED_MOTION);
  const enabled = canMove && wide;
  const grid = useRef<HTMLDivElement>(null);
  const [pitch, setPitch] = useState(0);

  useEffect(() => {
    const el = grid.current;
    if (!el || !enabled) return;
    const measure = () =>
      setPitch(
        columnPitch(
          [...el.querySelectorAll('[data-drop-column]')].map(
            (c) => c.getBoundingClientRect().left,
          ),
        ),
      );
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [enabled]);

  const dropAnimation = reducedMotion ? null : DROP_BACK;

  const sensors = useMemo(
    () => [
      pointer,
      // Space or Enter picks up and drops; Escape or Tab cancels, so leaving the button never drops by accident.
      KeyboardSensor.configure({
        offset: { x: pitch, y: 0 },
        keyboardCodes: {
          start: ['Space', 'Enter'],
          cancel: ['Escape', 'Tab'],
          end: ['Space', 'Enter'],
          up: [],
          down: [],
          left: ['ArrowLeft'],
          right: ['ArrowRight'],
        },
      }),
    ],
    [pitch],
  );

  return {
    enabled,
    reducedMotion,
    grid,
    dropAnimation,
    providerProps: {
      sensors,
      plugins: (defaults) => [
        ...defaults.filter((p) => p !== Accessibility),
        accessibility,
      ],
      onDragEnd: ({ operation: { source, target }, canceled }, manager) => {
        if (!source) return;
        const to = dropStatus(source.data.row.status, target?.id, canceled);
        // dnd-kit flies the copy back to the source card, which it measures after React has re-rendered. After a
        // move that card has left its column, and a removed element measures 0 by 0 at the window's top-left
        // corner. So a move gets no flight: the card is already in its new place. dnd-kit reads this after dragend.
        const feedback = manager.plugins.find(
          (plugin): plugin is Feedback => plugin instanceof Feedback,
        );
        if (!feedback)
          throw new Error(
            'Pipeline drag: dnd-kit Feedback plugin not found, so the drop animation cannot be set.',
          );
        feedback.dropAnimation = to ? null : dropAnimation;
        // The move reports its own failure (toast and rollback), as it does for the menu.
        if (to) void onMove(source.data.row.id, to);
      },
    },
  };
}
