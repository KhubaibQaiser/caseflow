import type { ContactDetail } from '@/lib/contracts/contact';
import {
  MATTER_TYPE_LABEL,
  REFERRAL_SOURCE_LABEL,
} from '@/lib/contracts/enums';

import { telHref } from '@/utils/tel-href';

import { DetailsRow } from './details-row';
import { Panel } from '../panel';

const link = 'text-accent underline-offset-3 hover:underline wrap-anywhere';

const missing = <span className="text-ink-2">Not provided</span>;

export function DetailsList({
  contact,
  phoneText,
}: {
  /** The phone as shown; formatted on the server so the phone library stays out of the browser bundle. */
  phoneText?: string;
  contact: Pick<
    ContactDetail,
    'phone' | 'email' | 'matterType' | 'referralSource' | 'summary'
  >;
}) {
  const { phone, email, matterType, referralSource, summary } = contact;
  return (
    <Panel title="Details">
      <dl className="text-13 grid-cols-label sm:grid-cols-label-wide m-0 grid gap-x-3 gap-y-2 sm:gap-x-4">
        <DetailsRow label="Phone">
          {phone ? (
            <a href={telHref(phone)} className={`${link} tnum`}>
              {phoneText ?? phone}
            </a>
          ) : (
            missing
          )}
        </DetailsRow>
        <DetailsRow label="Email">
          {email ? (
            <a href={`mailto:${email}`} className={link}>
              {email.slice(0, email.indexOf('@') + 1)}
              <wbr />
              {email.slice(email.indexOf('@') + 1)}
            </a>
          ) : (
            missing
          )}
        </DetailsRow>
        <DetailsRow label="Matter type">
          {MATTER_TYPE_LABEL[matterType]}
        </DetailsRow>
        <DetailsRow label="Referral source">
          {referralSource ? REFERRAL_SOURCE_LABEL[referralSource] : missing}
        </DetailsRow>
        <DetailsRow label="Matter summary">
          {summary ? (
            <p className="max-w-copy m-0 leading-relaxed wrap-anywhere whitespace-pre-wrap">
              {summary}
            </p>
          ) : (
            missing
          )}
        </DetailsRow>
      </dl>
    </Panel>
  );
}
