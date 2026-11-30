import type { Editor } from '@tiptap/react';
import Bold from 'lucide-react/icons/bold';
import Italic from 'lucide-react/icons/italic';
import List from 'lucide-react/icons/list';
import ListOrdered from 'lucide-react/icons/list-ordered';
import type { LucideIcon } from 'lucide-react/types';

type Tool = {
  name: string;
  label: string;
  keys: string;
  shortcut: string;
  icon: LucideIcon;
  active(e: Editor): boolean;
  run(e: Editor): void;
};

export const TOOLS: Tool[] = [
  {
    name: 'bold',
    label: 'Bold',
    keys: 'Control+B Meta+B',
    shortcut: 'Ctrl or Cmd+B',
    icon: Bold,
    active: (e) => e.isActive('bold'),
    run: (e) => e.chain().focus().toggleBold().run(),
  },
  {
    name: 'italic',
    label: 'Italic',
    keys: 'Control+I Meta+I',
    shortcut: 'Ctrl or Cmd+I',
    icon: Italic,
    active: (e) => e.isActive('italic'),
    run: (e) => e.chain().focus().toggleItalic().run(),
  },
  {
    name: 'bulletList',
    label: 'Bulleted list',
    keys: 'Control+Shift+8 Meta+Shift+8',
    shortcut: 'Ctrl or Cmd+Shift+8',
    icon: List,
    active: (e) => e.isActive('bulletList'),
    run: (e) => e.chain().focus().toggleBulletList().run(),
  },
  {
    name: 'orderedList',
    label: 'Numbered list',
    keys: 'Control+Shift+7 Meta+Shift+7',
    shortcut: 'Ctrl or Cmd+Shift+7',
    icon: ListOrdered,
    active: (e) => e.isActive('orderedList'),
    run: (e) => e.chain().focus().toggleOrderedList().run(),
  },
];
