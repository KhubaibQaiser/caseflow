'use client';

import * as RadixDialog from '@radix-ui/react-dialog';
import type { ReactNode } from 'react';

import { DialogScrim } from './dialog-scrim';

type DialogContentProps = {
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  /** Actions, primary last. Wrap Cancel in DialogClose. */
  footer: ReactNode;
};

/** A centred modal for decisions that need protected focus (discard changes, delete). */
export function DialogContent({
  title,
  description,
  children,
  footer,
}: DialogContentProps) {
  return (
    <RadixDialog.Portal>
      <DialogScrim />
      <RadixDialog.Content
        {...(description === undefined && { 'aria-describedby': undefined })}
        className="rounded-surface border-line bg-surface shadow-raised data-[state=open]:animate-pop-in data-[state=closed]:animate-pop-out max-h-dialog w-dialog fixed top-1/2 left-1/2 z-50 flex -translate-1/2 flex-col gap-2 overflow-y-auto border p-5"
      >
        <RadixDialog.Title className="text-ink m-0 text-base font-semibold">
          {title}
        </RadixDialog.Title>
        {description !== undefined && (
          <RadixDialog.Description className="text-13 text-ink-2 m-0">
            {description}
          </RadixDialog.Description>
        )}
        {children}
        <div className="mt-3 flex flex-wrap justify-end gap-2">{footer}</div>
      </RadixDialog.Content>
    </RadixDialog.Portal>
  );
}
