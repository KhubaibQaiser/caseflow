import type { ReactNode } from 'react';

import type { ContactRow } from '@/lib/contracts/contact';
import type { Status } from '@/lib/contracts/enums';
import type { ContactFacets } from '@/lib/contracts/facets';
import type { Filters } from '@/lib/contracts/filters';
import type {
  PipelineSort,
  PipelineSorts,
} from '@/lib/contracts/pipeline-sort';
import type { Result } from '@/lib/contracts/result';

import type { ColumnData, Columns } from '../rows';

export type BoardProps = {
  columns: Columns;
  /** The filters these columns were loaded under; "Show 50 more" repeats them. */
  filters: Filters;
  /** Each column's sort, as the URL asks for it; the columns were loaded in these orders. */
  sorts: PipelineSorts;
  facets: ContactFacets;
  /** The page title row; on a phone it hides on scroll while the status tabs stay. */
  header?: ReactNode;
  /** The `filters_open` cookie, read on the server. */
  filtersOpen: boolean;
  onMove(id: string, to: Status): Promise<Result<ContactRow>>;
  onLoadMore(input: {
    status: Status;
    filters: Filters;
    sort: PipelineSort;
    page: number;
  }): Promise<Result<Pick<ColumnData, 'rows' | 'matching'>>>;
};
