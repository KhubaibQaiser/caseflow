'use client';

import * as RadixDialog from '@radix-ui/react-dialog';

export function DialogScrim() {
  return (
    <RadixDialog.Overlay className="bg-scrim data-[state=open]:animate-fade-in data-[state=closed]:animate-fade-out fixed inset-0 z-40" />
  );
}
