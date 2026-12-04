'use client';

import { useRef } from 'react';
import type { FocusEvent, ReactElement } from 'react';

import {
  DropdownMenu,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu/dropdown-menu';
import { DropdownMenuContent } from '@/components/ui/dropdown-menu/dropdown-menu-content';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu/dropdown-menu-item';
import { DropdownMenuLabel } from '@/components/ui/dropdown-menu/dropdown-menu-label';
import { StatusPill } from '@/components/ui/pill/status-pill';
import { STATUSES, type Status } from '@/lib/contracts/enums';

/** The Radix menu itself, split from MoveMenu so its ~25 kB loads on the first click, not with the page. */
export function MoveMenuPopup({
  current,
  trigger,
  onSelect,
  keyboard,
  align,
}: {
  current: Status;
  trigger: ReactElement;
  onSelect(to: Status): void;
  /** Opened from the keyboard: Radix missed that keydown (it mounted after it), so focus the first item ourselves. */
  keyboard: boolean;
  align: 'start' | 'end';
}) {
  const pending = useRef(keyboard);
  // Radix puts focus on the menu itself as it opens; hand it to the first item, once.
  function onFirstFocus(event: FocusEvent<HTMLElement>) {
    if (!pending.current || event.target !== event.currentTarget) return;
    pending.current = false;
    event.currentTarget
      .querySelector<HTMLElement>('[role="menuitem"]')
      ?.focus();
  }

  return (
    <DropdownMenu defaultOpen>
      <DropdownMenuTrigger asChild>{trigger}</DropdownMenuTrigger>
      <DropdownMenuContent align={align} onFocus={onFirstFocus}>
        <DropdownMenuLabel>Move to</DropdownMenuLabel>
        {STATUSES.filter((s) => s !== current).map((s) => (
          <DropdownMenuItem key={s} onSelect={() => onSelect(s)}>
            <StatusPill status={s} />
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
