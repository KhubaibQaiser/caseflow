import type { Editor } from '@tiptap/react';
import { useEffect, useId, useRef, useState } from 'react';
import type { FormEvent } from 'react';

import { isAllowedHref } from '@/lib/contracts/rich-text-core';

import { normalizeHref } from './normalize-href';

/** The link address field: validates what was typed and applies it to the selection. */
export function useLinkForm(
  editor: Editor,
  current: string,
  onClose: () => void,
) {
  const [value, setValue] = useState(current);
  const [error, setError] = useState<string | null>(null);
  const errorId = useId();
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => field.current?.focus(), []);

  function apply(event: FormEvent) {
    event.preventDefault();
    event.stopPropagation(); // the composer is not a form, but keep Enter out of it
    const href = normalizeHref(value);
    if (!isAllowedHref(href)) {
      setError('Use an http, https or mailto link.');
      return;
    }
    const chain = editor.chain().focus();
    if (editor.state.selection.empty && !editor.isActive('link'))
      chain
        .insertContent({
          type: 'text',
          text: href.replace(/^mailto:/, ''),
          marks: [{ type: 'link', attrs: { href } }],
        })
        .run();
    else chain.extendMarkRange('link').setLink({ href }).run();
    onClose();
  }

  function remove() {
    editor.chain().focus().extendMarkRange('link').unsetLink().run();
    onClose();
  }

  function change(next: string) {
    setValue(next);
    setError(null);
  }

  return { value, error, errorId, field, apply, remove, change };
}
