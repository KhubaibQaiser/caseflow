import { useRef, useState, useTransition } from 'react';
import type { RefObject } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import type { SubmitHandler, UseFormReturn } from 'react-hook-form';

import { useSessionExpired } from '@/components/use-session-expired';
import { attempt as attemptWrite } from '@/lib/attempt';
import { markReturn } from '@/lib/auth/return-marker';
import { toast } from '@/components/ui/toaster';
import type { ContactDetail, ContactInput } from '@/lib/contracts/contact';

import {
  isName,
  type Name,
  type SubmitContact,
  type Values,
} from './contact-form-values';

type Banner =
  { kind: 'conflict' } | { kind: 'failed'; message?: string; retry: boolean };

type Options = {
  mode: 'create' | 'edit';
  initial?: ContactDetail;
  form: UseFormReturn<Values, unknown, ContactInput>;
  stamp: RefObject<string>;
  report(names: Name[]): void;
  markLeaving(): void;
  onSubmit: SubmitContact;
};

/** Submit, the save and its failure branches (expired session, conflict, validation, server), and the banner. */
export function useContactSave({
  mode,
  initial,
  form,
  stamp,
  report,
  markLeaving,
  onSubmit,
}: Options) {
  const router = useRouter();
  const pathname = usePathname();
  const expire = useSessionExpired();
  const [refreshing, startRefresh] = useTransition();
  const [banner, setBanner] = useState<Banner | null>(null);
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);

  const save = async (data: ContactInput) => {
    setBanner(null);
    const result = await attemptWrite(
      () => onSubmit(data, stamp.current),
      'save contact',
      'Network error.',
      { mode, id: initial?.id },
    );
    if (result.ok) {
      markLeaving();
      form.reset(form.getValues());
      toast.success('Contact saved');
      router.push(`/contacts/${result.data.id}`);
      return;
    }
    const { code, message, fieldErrors } = result.error;
    if (code === 'unauthorized') {
      // The typed values ride in this entry's history state; Back from sign-in restores them.
      window.history.replaceState(
        {
          ...window.history.state,
          caseflowDraft: {
            mode,
            id: initial?.id ?? null,
            values: form.getValues(),
            stamp: stamp.current,
          },
        },
        '',
      );
      markReturn(pathname); // tells /login that Back leads to this draft
      expire();
    } else if (code === 'conflict') {
      setBanner({ kind: 'conflict' });
      startRefresh(() => router.refresh()); // fetch the newer copy for Reload and Overwrite
    } else if (code === 'validation' && fieldErrors) {
      const names: Name[] = [];
      for (const [key, text] of Object.entries(fieldErrors)) {
        if (isName(key)) {
          form.setError(key, { type: 'server', message: text });
          names.push(key);
        }
      }
      if (names.length) report(names);
      // Errors that name no field (or only unknown ones) would vanish silently otherwise.
      if (!names.length || names.length < Object.keys(fieldErrors).length)
        setBanner({ kind: 'failed', message, retry: false });
    } else if (code === 'forbidden' || code === 'not_found') {
      setBanner({ kind: 'failed', message, retry: false });
    } else {
      setBanner({ kind: 'failed', retry: true });
    }
  };

  const run = () => {
    if (busy.current) return Promise.resolve();
    busy.current = true; // synchronous: a second click lands before React re-renders
    const valid: SubmitHandler<ContactInput> = async (data) => {
      setSaving(true);
      await save(data);
    };
    return form
      .handleSubmit(valid, (invalid) =>
        report(Object.keys(invalid).filter(isName)),
      )()
      .finally(() => {
        busy.current = false;
        setSaving(false);
      });
  };

  return {
    banner,
    clearBanner: () => setBanner(null),
    saving,
    refreshing,
    run,
  };
}
