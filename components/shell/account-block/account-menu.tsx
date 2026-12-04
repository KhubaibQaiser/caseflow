'use client';

import Lock from 'lucide-react/icons/lock';
import LogOut from 'lucide-react/icons/log-out';

import {
  DropdownMenu,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu/dropdown-menu';
import { DropdownMenuContent } from '@/components/ui/dropdown-menu/dropdown-menu-content';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu/dropdown-menu-item';
import { LazyTooltip } from '@/components/ui/tooltip/lazy-tooltip';

import { AccountTrigger } from './account-trigger';
import type { SignOut } from './account-block';
import { useAccountViewer } from '../use-account-viewer';

/** Radix menu + floating-ui: loaded lazily by AccountBlock, so it stays out of every page's first load. */
export function AccountMenu({
  signOut,
  defaultOpen = false,
}: {
  signOut: SignOut;
  /** Set when the stand-in was clicked while this code was loading. */
  defaultOpen?: boolean;
}) {
  const { displayName, isViewer, roleLabel, roleLine } = useAccountViewer();
  return (
    <DropdownMenu defaultOpen={defaultOpen}>
      <LazyTooltip
        content={`${displayName} · ${roleLabel}`}
        side="right"
        contentClassName="lg:hidden"
      >
        <DropdownMenuTrigger asChild>
          <AccountTrigger />
        </DropdownMenuTrigger>
      </LazyTooltip>
      <DropdownMenuContent side="right" align="end">
        <div className="flex flex-col gap-0.5 px-2 pt-1 pb-1.5">
          <span className="text-13 text-ink font-semibold">{displayName}</span>
          <span className="text-ink-2 inline-flex items-center gap-1 text-xs">
            {isViewer && <Lock aria-hidden className="size-3" />}
            {roleLine}
          </span>
        </div>
        <div role="separator" className="bg-line my-1 h-px" />
        <form action={signOut}>
          <DropdownMenuItem asChild onSelect={(e) => e.preventDefault()}>
            <button type="submit" className="w-full border-0 bg-transparent">
              <LogOut aria-hidden className="size-4" />
              Sign out
            </button>
          </DropdownMenuItem>
        </form>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
