import type { Note } from '@/lib/contracts/contact';
import { formatTimestamp, formatTimestampFull } from '@/lib/dates/labels';

import { RichText } from './rich-text';

export function NoteItem({ note, tz }: { note: Note; tz: string }) {
  return (
    <article className="border-line-soft border-t py-2.5 first:border-t-0 first:pt-0">
      <p className="text-ink-2 m-0 text-xs">
        {note.author.name} ·{' '}
        <time
          dateTime={note.createdAt}
          title={formatTimestampFull(note.createdAt, tz)}
          className="tnum"
        >
          {formatTimestamp(note.createdAt, tz)}
        </time>
      </p>
      <div className="text-13 mt-1 leading-relaxed wrap-anywhere">
        <RichText doc={note.bodyJson} />
      </div>
    </article>
  );
}
