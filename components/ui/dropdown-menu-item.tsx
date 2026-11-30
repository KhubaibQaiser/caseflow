'use client';

import * as RadixMenu from '@radix-ui/react-dropdown-menu';
import type { ComponentProps } from 'react';

import { cn } from '@/utils/cn';

export function DropdownMenuItem({
  className,
  ...props
}: ComponentProps<typeof RadixMenu.Item>) {
  return (
    <RadixMenu.Item
      className={cn(
        'text-13 text-ink data-highlighted:bg-canvas focus-visible:outline-accent rounded-ctl flex min-h-8 cursor-pointer items-center gap-2 px-2 outline-none select-none focus-visible:shadow-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid data-disabled:cursor-not-allowed data-disabled:opacity-45',
        'forced-colors:data-highlighted:bg-forced-selected forced-colors:data-highlighted:text-forced-on-selected forced-colors:data-highlighted:forced-color-adjust-none',
        className,
      )}
      {...props}
    />
  );
}
