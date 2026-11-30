import { Extension } from '@tiptap/react';
import { Plugin } from '@tiptap/pm/state';
import StarterKit from '@tiptap/starter-kit';

import { NOTE_MAX_CHARS, isAllowedHref } from '@/lib/contracts/rich-text-core';

// Refuses any change that would take the note past the limit, so typing and pasting stop at it.
// The server counts the plain text again (richPlainText); this only keeps the editor honest.
const LimitText = Extension.create({
  name: 'limitText',
  addProseMirrorPlugins() {
    return [
      new Plugin({
        filterTransaction: (tr) =>
          !tr.docChanged ||
          tr.doc.textBetween(0, tr.doc.content.size, '\n').length <=
            NOTE_MAX_CHARS,
      }),
    ];
  },
});

// Only what a note may carry; everything else StarterKit brings is off, so it cannot be typed or pasted.
export const extensions = [
  StarterKit.configure({
    heading: false,
    blockquote: false,
    code: false,
    codeBlock: false,
    horizontalRule: false,
    strike: false,
    underline: false,
    trailingNode: false,
    link: {
      autolink: true,
      openOnClick: false,
      defaultProtocol: 'https',
      protocols: ['mailto'],
      isAllowedUri: (url) => isAllowedHref(url),
      shouldAutoLink: (url) =>
        isAllowedHref(url.includes(':') ? url : `https://${url}`),
      HTMLAttributes: {
        target: '_blank',
        rel: 'noopener noreferrer nofollow',
        class: null,
      },
    },
  }),
  LimitText,
];
