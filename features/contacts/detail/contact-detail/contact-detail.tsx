'use client';

import type { ReactNode } from 'react';

import type { ContactDetail, ContactRow, Note } from '@/lib/contracts/contact';
import type { Status } from '@/lib/contracts/enums';
import type { Result } from '@/lib/contracts/result';
import type { RichDoc } from '@/lib/contracts/rich-text-core';

import { ContactHeader } from '../contact-header/contact-header';
import { DetailsList } from '../details-list/details-list';
import { FollowUpCard } from '../follow-up-card/follow-up-card';
import { Notes } from '../notes/notes';
import { useContactDetail } from './use-contact-detail';

type ContactDetailViewProps = {
  contact: ContactDetail;
  today: string;
  tz: string;
  /** The Server Actions, already bound to this contact's id. */
  onMove(to: Status): Promise<Result<ContactRow>>;
  onReschedule(followUpOn: string | null): Promise<Result<ContactRow>>;
  onAddNote(doc: RichDoc): Promise<Result<Note>>;
  /** The activity timeline, rendered on the server so its parsing never ships to the browser. */
  timeline: ReactNode;
  /** The phone in its display format, formatted on the server. */
  phoneText?: string;
};

/** The page body. Moves and reschedules show at once from the action's reply; the revalidated page replaces them. */
export function ContactDetailView({
  contact,
  today,
  tz,
  onMove,
  onReschedule,
  onAddNote,
  timeline,
  phoneText,
}: ContactDetailViewProps) {
  const { live, move, reschedule } = useContactDetail(
    contact,
    today,
    onMove,
    onReschedule,
  );

  return (
    <>
      <ContactHeader contact={live} today={today} tz={tz} onMove={move} />
      <div className="xl:grid-cols-detail grid items-start gap-3.5">
        <div className="flex min-w-0 flex-col gap-3.5">
          <FollowUpCard
            contact={live}
            today={today}
            onReschedule={reschedule}
          />
          <DetailsList contact={live} phoneText={phoneText} />
          <Notes notes={contact.notes} onAdd={onAddNote} tz={tz} />
        </div>
        {timeline}
      </div>
    </>
  );
}
