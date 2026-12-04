'use client';

import * as RadixMenu from '@radix-ui/react-dropdown-menu';
import type { ComponentProps } from 'react';

import { cn } from '@/utils/cn';

import { floatingClass } from '../floating';

export function DropdownMenuContent({
  className,
  sideOffset = 6,
  align = 'start',
  ...props
}: ComponentProps<typeof RadixMenu.Content>) {
  return (
    <RadixMenu.Portal>
      <RadixMenu.Content
        sideOffset={sideOffset}
        align={align}
        collisionPadding={8}
        className={cn(
          floatingClass,
          'min-w-45 origin-(--radix-dropdown-menu-content-transform-origin) p-1.5',
          className,
        )}
        {...props}
      />
    </RadixMenu.Portal>
  );
}
