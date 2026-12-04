import LogOut from 'lucide-react/icons/log-out';

import { Button } from '@/components/ui/button';

import type { SignOut } from './account-block/account-block';

/** The bordered Sign out button for the mobile Account sheet. */
export function SignOutForm({
  signOut,
  className,
}: {
  signOut: SignOut;
  className?: string;
}) {
  return (
    <form action={signOut} className={className}>
      <Button variant="ghost" size="sm" type="submit" className="w-full">
        <LogOut aria-hidden className="size-4" />
        Sign out
      </Button>
    </form>
  );
}
