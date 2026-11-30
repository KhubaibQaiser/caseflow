import { describe, expect, it } from 'vitest';

import type { ContactDetail } from '@/lib/contracts/contact';

import { DraftSchema } from './contact-draft';
import { isName, ORDER, valuesOf } from './contact-form-values';

describe('valuesOf', () => {
  it('starts a new contact empty, as a lead', () => {
    expect(valuesOf()).toEqual({
      fullName: '',
      email: '',
      phone: '',
      matterType: '',
      referralSource: '',
      status: 'lead',
      followUpOn: null,
      summary: '',
    });
  });

  it('turns null fields of a stored contact into empty strings', () => {
    const contact = {
      fullName: 'Marisol Ortega',
      email: null,
      phone: '+15551234567',
      matterType: 'family',
      referralSource: null,
      status: 'active',
      followUpOn: '2026-12-01',
      summary: null,
    } as unknown as ContactDetail;
    expect(valuesOf(contact)).toEqual({
      fullName: 'Marisol Ortega',
      email: '',
      phone: '+15551234567',
      matterType: 'family',
      referralSource: '',
      status: 'active',
      followUpOn: '2026-12-01',
      summary: '',
    });
  });
});

describe('field names', () => {
  it('knows the form fields and the email-or-phone error slot', () => {
    expect(isName('fullName')).toBe(true);
    expect(isName('contactMethod')).toBe(true);
    expect(isName('nope')).toBe(false);
    expect(ORDER.indexOf('contactMethod')).toBe(ORDER.indexOf('email') - 1);
  });
});

describe('DraftSchema', () => {
  const draft = {
    mode: 'edit',
    id: 'c1',
    values: { ...valuesOf(), fullName: 'Marisol Ortega' },
    stamp: '2026-11-17T10:00:00.000Z',
  };

  it('accepts a saved draft', () => {
    expect(DraftSchema.safeParse(draft).success).toBe(true);
    expect(
      DraftSchema.safeParse({ ...draft, mode: 'create', id: null }).success,
    ).toBe(true);
  });

  it('rejects a bad mode, an unknown status or a missing stamp', () => {
    expect(DraftSchema.safeParse({ ...draft, mode: 'copy' }).success).toBe(
      false,
    );
    expect(
      DraftSchema.safeParse({
        ...draft,
        values: { ...draft.values, status: 'won' },
      }).success,
    ).toBe(false);
    expect(DraftSchema.safeParse({ ...draft, stamp: undefined }).success).toBe(
      false,
    );
    expect(DraftSchema.safeParse(undefined).success).toBe(false);
  });
});
