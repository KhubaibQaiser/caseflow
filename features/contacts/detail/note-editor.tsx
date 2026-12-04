'use client';

import { EditorContent } from '@tiptap/react';
import { useId, useState } from 'react';
import type { Ref } from 'react';
import Link2 from 'lucide-react/icons/link-2';

import { LazyTooltip } from '@/components/ui/tooltip/lazy-tooltip';

import { LinkForm } from './link-form/link-form';
import { TOOLS } from './note-editor-tools';
import { useNoteEditor } from './use-note-editor';
import type { NoteDraft, NoteEditorHandle } from './use-note-editor';

export type { NoteDraft, NoteEditorHandle };

const toolClass =
  'grid size-8 shrink-0 cursor-pointer max-md:size-10 place-items-center rounded-ctl text-ink-2 transition-colors duration-150 hover:bg-track hover:text-ink aria-pressed:bg-accent-soft aria-pressed:text-accent forced-colors:aria-pressed:bg-forced-selected forced-colors:aria-pressed:text-forced-on-selected forced-colors:aria-pressed:forced-color-adjust-none';

type NoteEditorProps = {
  label: string;
  placeholder: string;
  describedBy?: string;
  invalid?: boolean;
  readOnly?: boolean;
  /** A draft saved before sign-in. Untrusted: it is checked against the note schema here. */
  restored?: unknown;
  onChange(draft: NoteDraft): void;
  /** Cmd or Ctrl+Enter. */
  onSubmit(): void;
  /** next/dynamic does not forward `ref`, so the handle travels as an ordinary prop. */
  handle?: Ref<NoteEditorHandle>;
};

/** The note composer: a small formatting toolbar over a contenteditable. Loaded on demand (Tiptap is large). */
export function NoteEditor({
  label,
  placeholder,
  describedBy,
  invalid,
  readOnly = false,
  restored,
  onChange,
  onSubmit,
  handle,
}: NoteEditorProps) {
  const [linkOpen, setLinkOpen] = useState(false);
  const toolbarId = useId();
  // Roving tabindex: the toolbar is one Tab stop, and Left/Right move between its tools.
  const [stop, setStop] = useState(0);
  const { editor, state } = useNoteEditor({
    label,
    describedBy,
    invalid,
    readOnly,
    restored,
    onChange,
    onSubmit,
    onLink: () => setLinkOpen(true),
    handle,
  });

  if (!editor)
    // Between the code landing and the editor existing: hold the space so nothing shifts.
    return <div aria-hidden className="h-28.25" />;

  // Toolbar, link form and body; the frame (border, ring, footer) belongs to the composer around it.
  return (
    <>
      <div
        role="toolbar"
        id={toolbarId}
        aria-label="Formatting"
        onKeyDown={(e) => {
          const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
          if (!step) return;
          const tools = [...e.currentTarget.querySelectorAll('button')];
          const at = tools.indexOf(document.activeElement as HTMLButtonElement);
          if (at < 0) return;
          e.preventDefault();
          tools[(at + step + tools.length) % tools.length]?.focus();
        }}
        className="border-line-soft flex flex-wrap items-center gap-0.5 border-b px-1.5 py-1 max-md:gap-1"
      >
        {TOOLS.map((t, i) => (
          <LazyTooltip key={t.name} content={`${t.label} (${t.shortcut})`}>
            <button
              type="button"
              aria-label={t.label}
              aria-pressed={state?.pressed[i] ?? false}
              aria-keyshortcuts={t.keys}
              disabled={readOnly}
              tabIndex={stop === i ? 0 : -1}
              onFocus={() => setStop(i)}
              // Keep the selection in the editor while a button is pressed.
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => t.run(editor)}
              className={toolClass}
            >
              <t.icon aria-hidden className="size-4" />
            </button>
          </LazyTooltip>
        ))}
        <LazyTooltip content="Link (Ctrl or Cmd+K)">
          <button
            type="button"
            aria-label="Link"
            aria-pressed={state?.link ?? false}
            aria-expanded={linkOpen}
            aria-keyshortcuts="Control+K Meta+K"
            disabled={readOnly}
            tabIndex={stop === TOOLS.length ? 0 : -1}
            onFocus={() => setStop(TOOLS.length)}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setLinkOpen((o) => !o)}
            className={toolClass}
          >
            <Link2 aria-hidden className="size-4" />
          </button>
        </LazyTooltip>
      </div>
      {linkOpen && (
        <LinkForm
          editor={editor}
          current={state?.href ?? ''}
          onClose={() => {
            setLinkOpen(false);
            editor.commands.focus();
          }}
        />
      )}
      <div className="relative">
        <EditorContent editor={editor} />
        {state?.empty && (
          <span
            aria-hidden
            className="text-ink-2 sm:text-13 pointer-events-none absolute start-3 top-2.5 text-base leading-relaxed"
          >
            {placeholder}
          </span>
        )}
      </div>
    </>
  );
}
