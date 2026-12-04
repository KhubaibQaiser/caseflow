'use client';

import {
  DropdownMenu,
  DropdownMenuRadioGroup,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu/dropdown-menu';
import { DropdownMenuContent } from '@/components/ui/dropdown-menu/dropdown-menu-content';
import { DropdownMenuLabel } from '@/components/ui/dropdown-menu/dropdown-menu-label';
import { DropdownMenuRadioItem } from '@/components/ui/dropdown-menu/dropdown-menu-radio-item';
import { PAGE_SIZES } from '@/lib/contracts/list-query';

import { CountButton } from './count-button';
import { usePageSizeMenu } from './use-page-size-menu';

/** The footer's page-size menu, opened from the "1–250 of N" button. Loaded lazily with the Radix menu. */
export function PageSizeMenu({
  from,
  to,
  matching,
  defaultOpen = false,
}: {
  from: number;
  to: number;
  matching: number;
  /** Set when the stand-in was clicked while this code was loading. */
  defaultOpen?: boolean;
}) {
  const { value, select } = usePageSizeMenu();
  return (
    <DropdownMenu defaultOpen={defaultOpen}>
      <DropdownMenuTrigger asChild>
        <CountButton from={from} to={to} matching={matching} />
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start">
        <DropdownMenuLabel>Rows per page</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={value} onValueChange={select}>
          {PAGE_SIZES.map((n) => (
            <DropdownMenuRadioItem key={n} value={String(n)}>
              {n} per page
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
