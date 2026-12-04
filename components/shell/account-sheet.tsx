'use client';

import { Dialog } from '@/components/ui/dialog/dialog';
import { Sheet } from '@/components/ui/sheet';

import type { SignOut } from './account-block/account-block';
import { AccountIdentity } from './account-identity';
import { SignOutForm } from './sign-out-form';

// Loaded on first tap of the Account tab, so the dialog code stays off first paint.
export function AccountSheet({
  signOut,
  onClose,
}: {
  signOut: SignOut;
  onClose: () => void;
}) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <Sheet
        side="right"
        title="Account"
        footer={<SignOutForm signOut={signOut} className="w-full" />}
      >
        <AccountIdentity />
      </Sheet>
    </Dialog>
  );
}
