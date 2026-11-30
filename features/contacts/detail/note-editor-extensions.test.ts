import { Editor } from '@tiptap/react';
import { afterEach, describe, expect, it } from 'vitest';

import { NOTE_MAX_CHARS } from '@/lib/contracts/rich-text-core';

import { extensions } from './note-editor-extensions';

let editor: Editor | undefined;
const make = (content = '') => (editor = new Editor({ extensions, content }));
afterEach(() => editor?.destroy());

describe('note editor limit', () => {
  it('accepts text up to the limit', () => {
    const e = make();
    e.commands.insertContent('a'.repeat(NOTE_MAX_CHARS));
    expect(e.getText()).toHaveLength(NOTE_MAX_CHARS);
  });

  it('refuses a change that would pass the limit', () => {
    const e = make();
    e.commands.insertContent('a'.repeat(NOTE_MAX_CHARS));
    e.commands.insertContent('b');
    expect(e.getText()).toBe('a'.repeat(NOTE_MAX_CHARS));
  });

  it('refuses one oversized paste in full', () => {
    const e = make();
    e.commands.insertContent('a'.repeat(NOTE_MAX_CHARS + 1));
    expect(e.isEmpty).toBe(true);
  });
});
