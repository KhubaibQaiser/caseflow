import {
  createColumnHelper,
  rowSortingFeature,
  tableFeatures,
} from '@tanstack/react-table';
import Link from 'next/link';

import { PhoneLink } from '@/components/ui/phone-link';
import { StatusPill } from '@/components/ui/pill/status-pill';
import { UrgencyPill } from '@/components/ui/pill/urgency-pill';

import { COLUMN_WIDTH, matterLabel, sourceLabel } from '../columns';
import type { SortKey } from '../columns';
import type { ListRow } from '../list-rows';

export const features = tableFeatures({ rowSortingFeature });
const helper = createColumnHelper<typeof features, ListRow>();

const muted = (text: string) => <span className="text-ink-2">{text}</span>;

// Fixed widths: with table-layout fixed, virtualized rows can't reflow the columns as they scroll in.
export const WIDTH: Record<string, number> = COLUMN_WIDTH;
export const SORT_BY_COLUMN: Record<string, SortKey> = {
  name: 'name',
  status: 'status',
  followUp: 'follow_up',
  waiting: 'waiting',
};

export const columns = helper.columns([
  helper.accessor('fullName', {
    id: 'name',
    header: 'Name',
    cell: ({ row: { original: r } }) => (
      <Link
        href={`/contacts/${r.id}`}
        // 250 rows of links would otherwise prefetch 250 detail pages.
        prefetch={false}
        title={r.fullName}
        // Inset ring: the truncating (and pinned) cell clips anything drawn outside it.
        className="text-ink rounded-ctl block truncate py-0.5 font-semibold no-underline hover:underline focus-visible:shadow-none focus-visible:-outline-offset-2"
      >
        {r.fullName}
      </Link>
    ),
  }),
  helper.accessor('matterType', {
    id: 'matter',
    header: 'Matter',
    enableSorting: false,
    cell: ({ row }) => matterLabel(row.original),
  }),
  helper.accessor('status', {
    id: 'status',
    header: 'Status',
    cell: ({ getValue }) => <StatusPill status={getValue()} />,
  }),
  helper.accessor('followUpOn', {
    id: 'followUp',
    header: 'Follow-up',
    cell: ({ row }) => <UrgencyPill {...row.original.followUp} />,
  }),
  helper.accessor('phone', {
    id: 'phone',
    header: 'Phone',
    enableSorting: false,
    cell: ({ getValue }) => {
      const phone = getValue();
      return phone ? <PhoneLink phone={phone} /> : muted('No phone');
    },
  }),
  helper.accessor('email', {
    id: 'email',
    header: 'Email',
    enableSorting: false,
    cell: ({ getValue }) => {
      const email = getValue();
      return email ? (
        <a
          href={`mailto:${email}`}
          title={email}
          className="text-ink-2 hover:text-ink block max-w-45 truncate underline-offset-3 hover:underline"
        >
          {email}
        </a>
      ) : (
        muted('No email')
      );
    },
  }),
  helper.accessor('referralSource', {
    id: 'source',
    header: 'Source',
    enableSorting: false,
    cell: ({ row }) => muted(sourceLabel(row.original)),
  }),
  helper.accessor('createdAt', {
    id: 'waiting',
    header: 'Waiting',
    cell: ({ row }) => muted(row.original.waiting),
  }),
]);
