import { describe, expect, expectTypeOf, it } from 'vitest';
import { contactFields, DbContactSchema } from './contact-row';

const db = {
  id: 'c1',
  full_name: 'Ana Ruiz',
  email: null,
  phone: '+15125550100',
  matter_type: 'family',
  referral_source: null,
  status: 'active',
  follow_up_on: '2026-11-10',
  created_at: '2026-11-01T10:00:00+00:00',
  updated_at: '2026-11-02T10:00:00+00:00',
};
const camel = {
  id: 'c1',
  fullName: 'Ana Ruiz',
  email: null,
  phone: '+15125550100',
  matterType: 'family',
  referralSource: null,
  status: 'active',
  followUpOn: '2026-11-10',
  createdAt: '2026-11-01T10:00:00+00:00',
  updatedAt: '2026-11-02T10:00:00+00:00',
};

describe('contactFields', () => {
  it('maps an untyped list row; fields stay unknown for the caller to validate', () => {
    const listRow: Record<string, unknown> = {
      ...db,
      urgency: 'overdue',
      days_overdue: 7,
    };
    const out = contactFields(listRow);
    expect(out).toEqual(camel);
    expectTypeOf(out.status).toBeUnknown();
  });

  it('maps a typed detail row and keeps its field types', () => {
    const detailRow = DbContactSchema.parse({
      ...db,
      summary: 's',
      notes: [],
      activities: [],
    });
    const out = contactFields(detailRow);
    expect(out).toEqual(camel);
    expectTypeOf(out.fullName).toBeString();
    expectTypeOf(out.status).toEqualTypeOf<'lead' | 'active' | 'closed'>();
    expectTypeOf(out.email).toEqualTypeOf<string | null>();
  });

  it('rejects a status outside the enum', () => {
    expect(DbContactSchema.safeParse({ ...db, status: 'deal' }).success).toBe(
      false,
    );
  });
});
