'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import UserRound from 'lucide-react/icons/user-round';

import type { SignOut } from '../account-block/account-block';
import { useAccountTab } from './use-account-tab';
import { useNavItems } from '../nav/use-nav-items';

const AccountSheet = dynamic(
  () => import('../account-sheet').then((m) => m.AccountSheet),
  { ssr: false },
);

const TAB =
  'text-ink-2 aria-[current=page]:text-accent forced-colors:aria-[current=page]:bg-forced-selected forced-colors:aria-[current=page]:text-forced-on-selected forced-colors:aria-[current=page]:forced-color-adjust-none flex flex-1 cursor-pointer flex-col items-center justify-center gap-0.5 border-0 bg-transparent text-xs font-semibold no-underline';

/** Below 768px. Sticky, clear of the home indicator. Account opens a sheet: the role must be visible here too. */
export function TabBar({ signOut }: { signOut: SignOut }) {
  const items = useNavItems();
  const { open, tab, show, hide } = useAccountTab();
  return (
    <div
      data-tab-bar
      className="border-line bg-surface pb-safe sticky bottom-0 z-30 border-t md:hidden"
    >
      <nav aria-label="Main" className="flex h-(--tabbar)">
        {items.map(({ href, label, icon: Icon, current }) => (
          <Link
            key={href}
            href={href}
            aria-current={current ? 'page' : undefined}
            className={TAB}
          >
            <Icon aria-hidden className="size-5" />
            {label}
          </Link>
        ))}
        <button
          type="button"
          ref={tab}
          aria-haspopup="dialog"
          onClick={show}
          className={TAB}
        >
          <UserRound aria-hidden className="size-5" />
          Account
        </button>
      </nav>
      {open && <AccountSheet signOut={signOut} onClose={hide} />}
    </div>
  );
}
