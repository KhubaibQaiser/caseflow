'use client';

import * as RadixMenu from '@radix-ui/react-dropdown-menu';
import Check from 'lucide-react/icons/check';
import type { ComponentProps } from 'react';

import { cn } from '@/utils/cn';

/** One-of-many inside a menu (menuitemradio), with a check on the chosen item. */
export function DropdownMenuRadioItem({
  className,
  children,
  ...props
}: ComponentProps<typeof RadixMenu.RadioItem>) {
  return (
    <RadixMenu.RadioItem
      className={cn(
        'text-13 text-ink data-highlighted:bg-canvas focus-visible:outline-accent rounded-ctl flex min-h-8 cursor-pointer items-center gap-2 pr-2 pl-7 outline-none select-none focus-visible:shadow-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid data-[state=checked]:font-semibold',
        'forced-colors:data-highlighted:bg-forced-selected forced-colors:data-highlighted:text-forced-on-selected forced-colors:data-highlighted:forced-color-adjust-none',
        'relative',
        className,
      )}
      {...props}
    >
      <RadixMenu.ItemIndicator className="absolute left-2 inline-flex">
        <Check aria-hidden className="text-accent size-3.5" />
      </RadixMenu.ItemIndicator>
      {children}
    </RadixMenu.RadioItem>
  );
}
