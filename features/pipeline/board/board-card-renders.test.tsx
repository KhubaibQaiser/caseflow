import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ok } from '@/lib/contracts/result';
import { FACETS } from '@/features/contacts/list/test-utils';
import { wrapper } from '@/lib/test-wrapper';
import { stubMedia } from '@/tests/stub-media';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => '/pipeline',
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock('@/components/ui/toaster', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

// Each card's follow-up text is unique to it, so the pill's renders count its card's.
const renders = new Map<string, number>();
vi.mock('@/components/ui/pill/urgency-pill', async (original) => ({
  ...(await original<typeof import('@/components/ui/pill/urgency-pill')>()),
  UrgencyPill: ({ text }: { text: string }) => {
    renders.set(text, (renders.get(text) ?? 0) + 1);
    return <span>{text}</span>;
  },
}));

import { Board } from './board';
import { pipelineRow } from '../test-utils';
import type { Columns, PipelineRow } from '../rows';

const card = (id: string, status: PipelineRow['status']) =>
  pipelineRow(id, status, {
    open: { tone: 'later', text: `due ${id}`, rank: 2 },
    closed: { tone: 'muted', text: `due ${id}`, rank: 3 },
  });

const cols = (): Columns => ({
  lead: {
    rows: [card('a', 'lead'), card('b', 'lead'), card('c', 'lead')],
    matching: 120,
    pages: 1,
  },
  active: {
    rows: [card('d', 'active'), card('e', 'active')],
    matching: 2,
    pages: 1,
  },
  closed: { rows: [], matching: 0, pages: 1 },
});

const props = (over: Partial<Parameters<typeof Board>[0]> = {}) => ({
  columns: cols(),
  filters: {},
  sorts: { lead: 'urgency', active: 'urgency', closed: 'urgency' } as const,
  facets: FACETS,
  filtersOpen: false,
  onMove: vi.fn().mockResolvedValue(ok(card('a', 'active'))),
  onLoadMore: vi.fn().mockResolvedValue(ok({ rows: [], matching: 120 })),
  ...over,
});

const count = (id: string) => renders.get(`due ${id}`) ?? 0;
const snapshot = (ids: string[]) => ids.map(count);

// Wide: every card is a DragCard. Narrow: the plain PipelineCard, which memoises on its own.
describe.each([
  ['drag on', true],
  ['drag off', false],
])('Board card renders (%s)', (_name, wide) => {
  beforeEach(() => {
    renders.clear();
    stubMedia(wide);
  });

  it('re-renders no card when the board renders again with the same columns', () => {
    const p = props();
    const { rerender } = render(<Board {...p} />, { wrapper: wrapper() });
    const before = snapshot(['a', 'b', 'c', 'd', 'e']);
    expect(before.every((n) => n > 0)).toBe(true);
    rerender(<Board {...p} />);
    expect(snapshot(['a', 'b', 'c', 'd', 'e'])).toEqual(before);
  });

  it('re-renders only the moved card when a card moves', async () => {
    const user = userEvent.setup();
    const p = props();
    const { container } = render(<Board {...p} />, { wrapper: wrapper() });
    const before = snapshot(['b', 'c', 'd', 'e']);
    const a = container.querySelector<HTMLElement>('[data-card="a"]')!;
    await user.click(within(a).getByRole('button', { name: /Move to/ }));
    await user.click(await screen.findByRole('menuitem', { name: 'Active' }));
    await waitFor(() => expect(p.onMove).toHaveBeenCalled());
    await waitFor(() =>
      expect(
        container.querySelector('[data-column="active"]')?.textContent,
      ).toContain('3'),
    );
    expect(snapshot(['b', 'c', 'd', 'e'])).toEqual(before);
  });

  it('does not re-render the cards already shown when Show 50 more appends rows', async () => {
    const user = userEvent.setup();
    const onLoadMore = vi.fn().mockResolvedValue(
      ok({
        rows: [card('f', 'lead'), card('g', 'lead')],
        matching: 120,
      }),
    );
    render(<Board {...props({ onLoadMore })} />, { wrapper: wrapper() });
    const before = snapshot(['a', 'b', 'c', 'd', 'e']);
    await user.click(screen.getByRole('button', { name: /Show 50 more/ }));
    await screen.findByText('Person f');
    expect(snapshot(['a', 'b', 'c', 'd', 'e'])).toEqual(before);
  });
});
