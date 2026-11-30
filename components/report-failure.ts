import { toast } from '@/components/ui/toaster';
import type { Failure } from '@/lib/contracts/result';

/** The words a screen uses for the shared failure cases. */
export type FailureCopy = {
  /** Finishes "You don't have permission to ...". */
  noun: string;
  /** The contact is gone. */
  gone: string;
  /** Any other failure; the server's own message when left out. */
  failed?: string;
};

/** Toasts a failed write; an expired session goes to sign-in instead. */
export function reportFailure(
  error: Failure,
  copy: FailureCopy,
  expired: () => void,
  retry: () => void,
) {
  if (error.code === 'unauthorized') expired();
  else if (error.code === 'forbidden')
    toast.error(`You don't have permission to ${copy.noun}.`);
  else if (error.code === 'not_found') toast.error(copy.gone);
  else
    toast.error(copy.failed ?? error.message, {
      action: { label: 'Retry', onClick: retry },
    });
}
