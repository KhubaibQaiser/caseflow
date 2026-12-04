'use client';

import {
  DropdownMenu,
  DropdownMenuRadioGroup,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu/dropdown-menu';
import { DropdownMenuContent } from '@/components/ui/dropdown-menu/dropdown-menu-content';
import { DropdownMenuLabel } from '@/components/ui/dropdown-menu/dropdown-menu-label';
import { DropdownMenuRadioItem } from '@/components/ui/dropdown-menu/dropdown-menu-radio-item';

import { SORT_OPTIONS } from '../columns';
import { SortButton } from './sort-button';
import { useSortMenu } from './use-sort-menu';

/** Below 768px, standing in for the clickable column headers. Loaded lazily by the toolbar. */
export function SortMenu({ className }: { className?: string }) {
  const { value, label, select } = useSortMenu();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <SortButton label={label} className={className} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>Sort by</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={value} onValueChange={select}>
          {SORT_OPTIONS.flatMap((o) =>
            (['asc', 'desc'] as const).map((dir) => (
              <DropdownMenuRadioItem
                key={`${o.key}:${dir}`}
                value={`${o.key}:${dir}`}
              >
                {o.label}, {o[dir]}
              </DropdownMenuRadioItem>
            )),
          )}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
