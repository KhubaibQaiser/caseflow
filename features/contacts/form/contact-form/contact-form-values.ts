import type { ContactDetail, ContactInput } from '@/lib/contracts/contact';
import type { Status } from '@/lib/contracts/enums';
import type { Result } from '@/lib/contracts/result';

export type Values = {
  fullName: string;
  email: string;
  phone: string;
  matterType: string;
  referralSource: string;
  status: Status;
  followUpOn: string | null;
  summary: string;
  /** Not an input: carries the email-or-phone rule's error. */
  contactMethod?: string;
};
export type Name = keyof Values;

// Summary order is page order; `contactMethod` sits where the email/phone pair is.
export const LABELS: Record<Name, string> = {
  fullName: 'Full name',
  contactMethod: 'Email or phone',
  email: 'Email',
  phone: 'Phone',
  matterType: 'Matter type',
  referralSource: 'Referral source',
  status: 'Status',
  followUpOn: 'Next follow-up',
  summary: 'Matter summary',
};
export const ORDER = Object.keys(LABELS) as Name[];
export const isName = (k: string): k is Name => k in LABELS;

/** `expectedUpdatedAt` is the contact's `updatedAt`, verbatim ('' when creating). */
export type SubmitContact = (
  input: ContactInput,
  expectedUpdatedAt: string,
) => Promise<Result<{ id: string }>>;

export const valuesOf = (c?: ContactDetail): Values => ({
  fullName: c?.fullName ?? '',
  email: c?.email ?? '',
  phone: c?.phone ?? '',
  matterType: c?.matterType ?? '',
  referralSource: c?.referralSource ?? '',
  status: c?.status ?? 'lead',
  followUpOn: c?.followUpOn ?? null,
  summary: c?.summary ?? '',
});
