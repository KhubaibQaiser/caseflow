import { useEffect, useRef, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import type { Resolver } from 'react-hook-form';

import {
  makeContactInputSchema,
  type ContactDetail,
  type ContactInput,
} from '@/lib/contracts/contact';

import { DraftSchema } from './contact-draft';
import {
  LABELS,
  ORDER,
  valuesOf,
  type Name,
  type Values,
} from './contact-form-values';

/** Form setup, the draft restore after a session expiry, and the error summary's data. */
export function useContactForm({
  mode,
  initial,
  today,
}: {
  mode: 'create' | 'edit';
  initial?: ContactDetail;
  today: string;
}) {
  // The errors the last failed submit reported; the summary shows these while they stay unfixed.
  const [reported, setReported] = useState<Name[]>([]);
  const [attempt, setAttempt] = useState(0);
  // Frozen at open: a conflict refresh hands us a newer `initial`, but Save must keep proving what the edits were based on.
  const initialId = initial?.id;
  const stamp = useRef(initial?.updatedAt ?? '');

  const resolver = zodResolver(
    makeContactInputSchema({
      today,
      previousFollowUpOn: initial?.followUpOn,
      previousPhone: initial?.phone,
    }),
  ) as unknown as Resolver<Values, unknown, ContactInput>;
  const form = useForm<Values, unknown, ContactInput>({
    resolver,
    mode: 'onTouched',
    shouldFocusError: false, // the error summary takes focus
    defaultValues: valuesOf(initial),
  });
  const {
    reset,
    control,
    formState: { errors, isDirty },
  } = form;

  // Back from the sign-in page after a session expiry: put the typed values (and their stamp) back.
  useEffect(() => {
    const draft = DraftSchema.safeParse(window.history.state?.caseflowDraft);
    // A draft belongs to one form: another contact's, or create vs edit, is not ours.
    if (
      !draft.success ||
      draft.data.mode !== mode ||
      draft.data.id !== (initialId ?? null)
    )
      return;
    const rest = Object.fromEntries(
      Object.entries(window.history.state).filter(
        ([k]) => k !== 'caseflowDraft',
      ),
    );
    window.history.replaceState(rest, '');
    stamp.current = draft.data.stamp;
    reset(draft.data.values, { keepDefaultValues: true }); // differs from the defaults, so dirty
  }, [reset, mode, initialId]);

  const status = useWatch({ control, name: 'status' });
  const followUpOn = useWatch({ control, name: 'followUpOn' });
  const summary = useWatch({ control, name: 'summary' });
  const err = (n: Name) => errors[n]?.message;

  const report = (names: Name[]) => {
    setReported(ORDER.filter((n) => names.includes(n)));
    setAttempt((a) => a + 1);
  };

  const summaryErrors = reported.flatMap((n) => {
    const message = err(n);
    return message ? [{ id: n, label: LABELS[n], message }] : [];
  });

  const reloadLatest = () => {
    reset(valuesOf(initial));
    stamp.current = initial?.updatedAt ?? '';
    setReported([]);
  };

  return {
    form,
    stamp,
    isDirty,
    status,
    followUpOn,
    summary,
    err,
    contactMethodError: err('contactMethod'),
    report,
    summaryErrors,
    attempt,
    reloadLatest,
  };
}
