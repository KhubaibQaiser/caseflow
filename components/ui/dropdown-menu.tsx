'use client';

import * as RadixMenu from '@radix-ui/react-dropdown-menu';
import type { ComponentProps } from 'react';
// Non-modal, like the WAI-ARIA menu button: no aria-hidden over the page (axe aria-hidden-focus) and no scroll lock.
export function DropdownMenu({
  modal = false,
  ...props
}: ComponentProps<typeof RadixMenu.Root>) {
  return <RadixMenu.Root modal={modal} {...props} />;
}
export const DropdownMenuTrigger = RadixMenu.Trigger;

export const DropdownMenuRadioGroup = RadixMenu.RadioGroup;

export { DropdownMenuContent } from './dropdown-menu-content';
export { DropdownMenuItem } from './dropdown-menu-item';
export { DropdownMenuLabel } from './dropdown-menu-label';
export { DropdownMenuRadioItem } from './dropdown-menu-radio-item';
