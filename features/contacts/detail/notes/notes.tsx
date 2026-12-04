'use client';

import { formatCount } from '@/utils/format-count';
import dynamic from 'next/dynamic';

import { Button } from '@/components/ui/button';
import { ErrorText } from '@/components/form/error-text';
import { Can } from '@/lib/auth/permissions-context';
import type { Note } from '@/lib/contracts/contact';
import type { Result } from '@/lib/contracts/result';
import { NOTE_MAX_CHARS, type RichDoc } from '@/lib/contracts/rich-text-core';

import { NoteItem } from './note-item';
import { Panel } from '../panel';
import { useNotes } from './use-notes';

// Tiptap is large and the composer is not needed for first paint, so it loads after hydration.
// The placeholder holds the editor's height, so nothing shifts when it lands.
const NoteEditor = dynamic(
  () => import('../note-editor').then((m) => m.NoteEditor),
  {
    ssr: false,
    loading: () => <div aria-hidden className="h-28.25" />,
  },
);

/** Newest first. The composer is for roles with notes.write; everyone else reads. */
export function Notes({
  notes,
  onAdd,
  tz,
}: {
  notes: Note[];
  onAdd(doc: RichDoc): Promise<Result<Note>>;
  tz: string;
}) {
  const {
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
  } = useNotes(notes, onAdd);

  return (
    <Panel title="Notes" count={shown.length}>
      <Can
        p="notes.write"
        fallback={
          <p className="border-line bg-panel rounded-ctl text-13 text-ink-2 m-0 mb-3 border px-3 py-2.5">
            Viewers can read notes but can&apos;t add them.
          </p>
        }
      >
        <div className="mb-3 flex flex-col gap-2">
          {/* One frame: toolbar, editor and footer. Focus anywhere inside lights all of it. */}
          <div
            data-note-composer
            className="border-control-border bg-surface rounded-ctl focus-within:border-accent focus-within:outline-accent has-[[aria-invalid=true]]:border-overdue has-[[aria-invalid=true]]:focus-within:outline-overdue max-w-2xl border transition-colors duration-150 focus-within:outline-1 focus-within:outline-offset-0 focus-within:outline-solid"
          >
            <NoteEditor
              handle={editor}
              label="Add a note"
              placeholder="Add a note…"
              describedBy={
                [failure && errorId, showCounter && counterId]
                  .filter(Boolean)
                  .join(' ') || undefined
              }
              invalid={failure !== null}
              readOnly={pending}
              restored={restored}
              onChange={changeDraft}
              onSubmit={() => void submit()}
            />
            <div className="border-line-soft flex items-center justify-between gap-3 border-t py-2 ps-3 pe-2">
              <span className="text-ink-2 text-xs leading-snug">
                Notes are visible to the whole intake team.
                <span className="pointer-coarse:hidden">
                  {' '}
                  Ctrl or Cmd+Enter saves.
                </span>
                {showCounter && (
                  <span
                    id={counterId}
                    className={
                      length >= NOTE_MAX_CHARS
                        ? 'tnum text-ink ms-2 font-semibold'
                        : 'tnum ms-2'
                    }
                  >
                    {formatCount(length)} / {formatCount(NOTE_MAX_CHARS)}
                  </span>
                )}
              </span>
              <Button
                variant="primary"
                size="sm"
                disabled={!text && !pending}
                pending={pending}
                pendingLabel="Saving…"
                onClick={() => void submit()}
              >
                Save note
              </Button>
            </div>
          </div>
          {failure && (
            <div role="alert">
              <ErrorText id={errorId}>{failure.message}</ErrorText>
            </div>
          )}
        </div>
      </Can>
      <p role="status" className="sr-only">
        {announce}
      </p>
      {shown.length === 0 ? (
        // Writers get the composer above as the invitation; only readers need telling.
        !canWrite && <p className="text-13 text-ink-2 m-0">No notes yet.</p>
      ) : (
        <div className="max-w-2xl">
          {shown.map((n) => (
            <NoteItem key={n.id} note={n} tz={tz} />
          ))}
        </div>
      )}
    </Panel>
  );
}
