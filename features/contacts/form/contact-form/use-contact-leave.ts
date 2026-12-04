import { useState } from 'react';
import { useRouter } from 'next/navigation';

import { useUnsavedGuard } from '../../../../components/form/use-unsaved-guard';

/** The unsaved-changes guard and the Discard changes? dialog's state. */
export function useContactLeave(isDirty: boolean, backHref: string) {
  const router = useRouter();
  const [leaving, setLeaving] = useState(false);
  // Where a discard goes; set while the Discard changes? dialog is open.
  const [leaveTo, setLeaveTo] = useState<string | null>(null);
  useUnsavedGuard(isDirty && !leaving, setLeaveTo);

  return {
    leaving,
    markLeaving: () => setLeaving(true),
    leaveTo,
    cancel: () => (isDirty ? setLeaveTo(backHref) : router.push(backHref)),
    discard: () => {
      setLeaving(true);
      router.push(leaveTo ?? backHref);
    },
    closeDialog: () => setLeaveTo(null),
  };
}
