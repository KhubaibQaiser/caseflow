import { describe, expect, it } from 'vitest';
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
  it('maps a list row (RPC columns beyond the contact are ignored)', () => {
    const listRow = DbContactSchema.parse({
      ...db,
      urgency: 'overdue',
      days_overdue: 7,
    });
    expect(contactFields(listRow)).toEqual(camel);
  });

  it('maps a detail row (notes and activities are ignored)', () => {
    const detailRow = DbContactSchema.parse({
      ...db,
      summary: 's',
      notes: [],
      activities: [],
    });
    expect(contactFields(detailRow)).toEqual(camel);
  });

  it('rejects a status outside the enum', () => {
    expect(DbContactSchema.safeParse({ ...db, status: 'deal' }).success).toBe(
      false,
    );
  });
});
