import { useEditor, useEditorState } from '@tiptap/react';
import { useEffect, useImperativeHandle, useMemo, useRef } from 'react';
import type { Ref } from 'react';

import { safeParseRichDoc } from '@/lib/contracts/rich-text';
import { richPlainText, type RichDoc } from '@/lib/contracts/rich-text-core';
import { cn } from '@/utils/cn';

import { extensions } from './note-editor-extensions';
import { TOOLS } from './note-editor-tools';

export type NoteDraft = { doc: RichDoc; text: string };
export type NoteEditorHandle = { focus(): void; clear(): void };

type Options = {
  label: string;
  describedBy?: string;
  invalid?: boolean;
  readOnly: boolean;
  /** A draft saved before sign-in. Untrusted: it is checked against the note schema here. */
  restored?: unknown;
  onChange(draft: NoteDraft): void;
  onSubmit(): void;
  /** Cmd or Ctrl+K. */
  onLink(): void;
  handle?: Ref<NoteEditorHandle>;
};

/** The Tiptap instance behind the note composer, and the toolbar state read from it. */
export function useNoteEditor({
  label,
  describedBy,
  invalid,
  readOnly,
  restored,
  onChange,
  onSubmit,
  onLink,
  handle,
}: Options) {
  // The editor's handlers outlive a render, so they read the latest callbacks from here.
  const latest = useRef({ onChange, onSubmit, onLink });
  useEffect(() => {
    latest.current = { onChange, onSubmit, onLink };
  });
  const initialDoc = useMemo(() => {
    const p = safeParseRichDoc(restored);
    return p.success ? p.data : undefined;
  }, [restored]);

  const editor = useEditor({
    extensions,
    content: initialDoc,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        role: 'textbox',
        'aria-multiline': 'true',
        'aria-label': label,
        'aria-keyshortcuts': 'Control+Enter Meta+Enter',
        class: cn(
          // Borderless: the composer's frame carries the border and the focus ring.
          'text-ink min-h-18 cursor-text px-3 py-2.5 text-base leading-relaxed wrap-anywhere outline-none sm:text-13 focus-visible:shadow-none focus-visible:outline-none',
          '[&_p]:m-0 [&_li>p]:m-0 [&_ul]:m-0 [&_ol]:m-0 [&_ul]:list-disc [&_ol]:list-decimal [&_ul]:ps-5 [&_ol]:ps-5',
          '[&_a]:text-accent [&_a]:underline [&_a]:underline-offset-3',
        ),
      },
      handleKeyDown: (_view, event) => {
        const mod = event.metaKey || event.ctrlKey;
        if (mod && event.key === 'Enter') {
          event.preventDefault();
          latest.current.onSubmit();
          return true;
        }
        if (mod && !event.shiftKey && event.key.toLowerCase() === 'k') {
          event.preventDefault();
          latest.current.onLink();
          return true;
        }
        return false;
      },
    },
    onUpdate: ({ editor: e }) => {
      // Tiptap only emits the nodes and marks enabled above; the server validates the shape again.
      // ProseMirror attrs are prototype-less objects, which a Server Action argument cannot carry
      // (React sends them as "$T" placeholders), so round-trip to plain JSON.
      const doc = JSON.parse(JSON.stringify(e.getJSON())) as RichDoc;
      latest.current.onChange({ doc, text: richPlainText(doc).trim() });
    },
  });

  useEffect(() => {
    editor?.setEditable(!readOnly, false); // not an edit: do not announce it
  }, [editor, readOnly]);

  // Tiptap does not announce its starting content; tell the composer about a restored draft once.
  const announced = useRef(false);
  useEffect(() => {
    if (!editor || !initialDoc || announced.current) return;
    announced.current = true;
    latest.current.onChange({
      doc: initialDoc,
      text: richPlainText(initialDoc).trim(),
    });
  }, [editor, initialDoc]);

  // aria-invalid and aria-describedby ride on the contenteditable itself.
  useEffect(() => {
    const el = editor?.view.dom;
    if (!el) return;
    if (invalid) el.setAttribute('aria-invalid', 'true');
    else el.removeAttribute('aria-invalid');
    if (describedBy) el.setAttribute('aria-describedby', describedBy);
    else el.removeAttribute('aria-describedby');
  }, [editor, invalid, describedBy]);

  useImperativeHandle(
    handle,
    () => ({
      focus: () => editor?.commands.focus('end'),
      clear: () => editor?.commands.clearContent(true),
    }),
    [editor],
  );

  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      empty: e?.isEmpty ?? true,
      pressed: TOOLS.map((t) => (e ? t.active(e) : false)),
      link: e?.isActive('link') ?? false,
      href: (e?.getAttributes('link').href as string | undefined) ?? '',
    }),
  });

  return { editor, state };
}
