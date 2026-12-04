import { usePathname } from 'next/navigation';
import { useEffect, useId, useRef, useState } from 'react';

import { useSessionExpired } from '@/components/use-session-expired';
import { usePermission } from '@/lib/auth/permissions-context';
import type { Note } from '@/lib/contracts/contact';
import type { Result } from '@/lib/contracts/result';
import { NOTE_MAX_CHARS, type RichDoc } from '@/lib/contracts/rich-text-core';

import { attemptWrite } from '../action-result';
import type { NoteDraft, NoteEditorHandle } from '../note-editor';

const COUNTER_FROM = Math.floor(NOTE_MAX_CHARS * 0.8) + 1;
const DRAFT_KEY = 'caseflowNoteDraft';

// Browser-only and pure, so the lazy initial state survives StrictMode's double call. It is only a
// candidate: the editor chunk checks it against the note schema (Zod stays out of this bundle).
function readDraft(): unknown {
  if (typeof window === 'undefined') return null;
  return window.history.state?.[DRAFT_KEY] ?? null;
}

const FAILED = 'Note not saved. Check your connection and save again.';

type Failure = { message: string };

/** The composer's draft and save, and the notes shown: the server's list plus any saved here and not yet revalidated. */
export function useNotes(
  notes: Note[],
  onAdd: (doc: RichDoc) => Promise<Result<Note>>,
) {
  const [restored] = useState(readDraft);
  const [draft, setDraft] = useState<NoteDraft | null>(null);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [announce, setAnnounce] = useState('');
  // Notes saved here, shown until the server's list (after revalidation) includes them.
  const [added, setAdded] = useState<Note[]>([]);
  const editor = useRef<NoteEditorHandle>(null);
  // State lags a render behind a fast second keypress; the ref doesn't.
  const inflight = useRef(false);
  const errorId = useId();
  const counterId = useId();
  const canWrite = usePermission('notes.write');
  const expired = useSessionExpired();
  const pathname = usePathname();

  // Back from sign-in after a session expiry: the history entry still carries the note.
  useEffect(() => {
    if (readDraft() === null) return;
    const rest = Object.fromEntries(
      Object.entries(window.history.state).filter(([k]) => k !== DRAFT_KEY),
    );
    window.history.replaceState(rest, '');
  }, []);

  const text = draft?.text ?? '';
  const length = text.length;
  const showCounter = length >= COUNTER_FROM;
  const shown = [
    ...added.filter((a) => !notes.some((n) => n.id === a.id)),
    ...notes,
  ];

  function changeDraft(d: NoteDraft) {
    setDraft(d);
    setFailure(null); // editing again retires the last error
    // Typing retires the message; the editor's own clear after a save must not.
    if (d.text) setAnnounce('');
  }

  async function submit() {
    if (inflight.current || !draft || !text) return;
    inflight.current = true;
    setPending(true);
    setFailure(null);
    setAnnounce('');
    const result = await attemptWrite(() => onAdd(draft.doc), 'save the note');
    inflight.current = false;
    setPending(false);
    if (result.ok) {
      setAdded((list) => [result.data, ...list]);
      setDraft(null);
      editor.current?.clear();
      setAnnounce('Note added.');
      editor.current?.focus();
      return;
    }
    const { code, message, fieldErrors } = result.error;
    if (code === 'unauthorized') {
      window.history.replaceState(
        { ...window.history.state, [DRAFT_KEY]: draft.doc },
        '',
      );
      // Tells /login that Back leads to this draft. Loaded here, on the rare path: the marker pulls in
      // Zod, which would put 30 kB on every first load of this page.
      const { markReturn } = await import('@/lib/auth/return-marker');
      markReturn(pathname);
      expired();
    } else if (code === 'forbidden') {
      setFailure({ message: "You don't have permission to add notes." });
    } else if (code === 'validation') {
      setFailure({ message: fieldErrors?.body ?? message });
    } else {
      // Whatever the cause, the draft is kept and Save note sends it again.
      setFailure({ message: FAILED });
    }
  }

  return {
    restored,
    pending,
    failure,
    announce,
    editor,
    errorId,
    counterId,
    canWrite,
    length,
    text,
    showCounter,
    shown,
    changeDraft,
    submit,
  };
}
