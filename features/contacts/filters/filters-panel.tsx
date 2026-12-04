'use client';

import type { RefObject } from 'react';

import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog/dialog';
import { Sheet } from '@/components/ui/sheet';
import type { ContactFacets } from '@/lib/contracts/facets';

import { Aside } from './aside';
import { Groups } from './groups';
import { useFiltersPanelView } from './use-filters-panel-view';

type FiltersPanelProps = {
  open: boolean;
  /** Called with false by Apply, Cancel, the close button and Esc. The owner returns focus to the Filters button. */
  onOpenChange(open: boolean): void;
  facets: ContactFacets;
  /** The pipeline fixes status per column. */
  hideStatus?: boolean;
  /** The Filters button: the sheet hands focus back to it (it is not a Dialog trigger). */
  returnFocusTo?: RefObject<HTMLElement | null>;
  /** Move focus into the side panel when it opens. */
  focusOnOpen?: boolean;
};

/**
 * Desktop: a fixed side panel over a backdrop. It is pointer-modal (a click on the backdrop closes it, so the page
 * behind can't be used) but keyboard non-modal: no focus trap, and Tab can still leave it, which is intended.
 * Esc closes it from anywhere. Narrow: a modal sheet. Both edit a draft until Apply.
 */
export function FiltersPanel(props: FiltersPanelProps) {
  const { open, onOpenChange, returnFocusTo } = props;
  const { desktop, draft, apply, cancel, shown, blocked } = useFiltersPanelView(
    open,
    onOpenChange,
    returnFocusTo,
  );

  const footer = (
    <>
      <Button variant="ghost" onClick={cancel} className="flex-5 max-lg:h-10">
        Cancel
      </Button>
      <Button
        variant="primary"
        onClick={apply}
        disabledReason={blocked}
        className="flex-7 max-lg:h-10"
      >
        Apply
      </Button>
    </>
  );
  const clearAll = (
    <Button variant="link" onClick={draft.clearAll} className="text-13">
      Clear all
    </Button>
  );
  const title = (
    <>
      Filters <span className="text-ink-2 font-medium">· {draft.groups}</span>
    </>
  );
  const body = (
    <Groups draft={draft} facets={props.facets} hideStatus={props.hideStatus} />
  );

  if (!desktop)
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <Sheet
          side="right"
          title={title}
          actions={clearAll}
          closeLabel="Close filters"
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            returnFocusTo?.current?.focus();
          }}
          footer={footer}
        >
          {body}
        </Sheet>
      </Dialog>
    );
  if (!open && !shown) return null;
  return (
    <Aside
      closing={!open}
      title={title}
      actions={clearAll}
      footer={footer}
      onClose={cancel}
      focusOnOpen={props.focusOnOpen}
    >
      {body}
    </Aside>
  );
}
