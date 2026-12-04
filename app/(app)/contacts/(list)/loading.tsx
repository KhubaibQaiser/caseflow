import { headroomLayout } from '@/components/shell/headroom-layout';
import { listPageFrame } from '@/features/contacts/list/frame';
import { TableSkeleton } from '@/features/contacts/list/table-skeleton/table-skeleton';
import { CardsSkeleton } from '@/features/contacts/list/cards-skeleton';
import { ToolbarSkeleton } from '@/features/contacts/list/toolbar-skeleton';
import { HeaderSkeleton } from '@/features/contacts/list/header-skeleton';

/** Table-shaped: the same header, toolbar and 36px rows the list lands in, so nothing shifts. */
export default function ContactsLoading() {
  return (
    <div aria-busy="true" className={listPageFrame}>
      <span className="sr-only" role="status">
        Loading contacts
      </span>
      <div className={headroomLayout}>
        <HeaderSkeleton titleWidth="w-28" />
        <ToolbarSkeleton />
      </div>
      <TableSkeleton rows={12} className="hidden flex-1 md:block" />
      <CardsSkeleton rows={12} className="md:hidden" />
    </div>
  );
}
