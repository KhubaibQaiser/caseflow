import Lock from 'lucide-react/icons/lock';

import { useAccountViewer } from './use-account-viewer';

/** The mobile Account sheet's name and role badge. */
export function AccountIdentity() {
  const { displayName, isViewer, roleLine } = useAccountViewer();
  return (
    <div className="flex flex-col gap-1">
      <span className="text-ink text-13 font-semibold">{displayName}</span>
      <span className="text-ink-2 border-lead-border rounded-pill inline-flex items-center gap-1 self-start border px-1.75 text-xs leading-4.5 font-semibold">
        {isViewer && <Lock aria-hidden className="size-2.75" />}
        {roleLine}
      </span>
    </div>
  );
}
