'use client';

import * as RadixMenu from '@radix-ui/react-dropdown-menu';
import type { ComponentProps } from 'react';

import { cn } from '@/utils/cn';

export function DropdownMenuLabel({
  className,
  ...props
}: ComponentProps<typeof RadixMenu.Label>) {
  return (
    <RadixMenu.Label
      className={cn('text-ink-2 px-2 pt-1 pb-1.5 text-xs', className)}
      {...props}
    />
  );
}
