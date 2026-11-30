'use client';

import {
  MATTER_TYPES,
  MATTER_TYPE_LABEL,
  REFERRAL_SOURCES,
  REFERRAL_SOURCE_LABEL,
  STATUSES,
  STATUS_LABEL,
} from '@/lib/contracts/enums';
import type { ContactFacets } from '@/lib/contracts/facets';

import { CheckList } from './check-list';
import { DateRange } from './date-range';
import { MESSAGES } from './filter-messages';
import { FollowUp } from './follow-up';
import { Group } from './group';
import type { FilterDraftState } from './use-filter-draft';
import { useGroups } from './use-groups';

export function Groups({
  draft: d,
  facets,
  hideStatus,
}: {
  draft: FilterDraftState;
  facets: ContactFacets;
  hideStatus?: boolean;
}) {
  const { desktop, initial } = useGroups(d);
  return (
    <>
      {!hideStatus && (
        <Group
          title="Status"
          selected={d.draft.status?.length}
          defaultOpen={initial.status}
        >
          <CheckList
            draft={d}
            field="status"
            values={STATUSES}
            labels={STATUS_LABEL}
            counts={facets.facets.status}
          />
        </Group>
      )}
      <Group
        title="Follow-up"
        selected={d.draft.fu ? 1 : 0}
        defaultOpen={initial.fu}
      >
        <FollowUp draft={d} counts={facets.facets.followUp} />
      </Group>
      <Group
        title="Matter type"
        selected={d.draft.matter?.length}
        collapsible={!desktop}
        defaultOpen={initial.matter}
      >
        <CheckList
          draft={d}
          field="matter"
          values={MATTER_TYPES}
          labels={MATTER_TYPE_LABEL}
          counts={facets.facets.matterType}
        />
      </Group>
      <Group
        title="Referral source"
        selected={d.draft.source?.length}
        collapsible={!desktop}
        defaultOpen={initial.source}
      >
        <CheckList
          draft={d}
          field="source"
          values={REFERRAL_SOURCES}
          labels={REFERRAL_SOURCE_LABEL}
          counts={facets.facets.referralSource}
        />
      </Group>
      <Group
        title="Created date"
        selected={d.draft.createdFrom || d.draft.createdTo ? 1 : 0}
        collapsible
        defaultOpen={initial.created}
      >
        <DateRange
          idPrefix="filters-created"
          from={d.draft.createdFrom}
          to={d.draft.createdTo}
          error={d.errors.created && MESSAGES[d.errors.created]}
          onFrom={(createdFrom) => d.set({ createdFrom })}
          onTo={(createdTo) => d.set({ createdTo })}
        />
      </Group>
    </>
  );
}
