import 'server-only';
import { z } from 'zod';
import { STATUSES } from '@/lib/contracts/enums';

// A contact as the database returns it. The single source of the snake_case shape.
export const DbContactSchema = z.object({
  id: z.string(),
  full_name: z.string(),
  email: z.string().nullable(),
  phone: z.string().nullable(),
  matter_type: z.string(),
  referral_source: z.string().nullable(),
  status: z.enum(STATUSES),
  follow_up_on: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});
export type DbContact = z.infer<typeof DbContactSchema>;

// The one place a database row becomes camelCase. Callers validate the result.
export const contactFields = (c: DbContact) => ({
  id: c.id,
  fullName: c.full_name,
  email: c.email,
  phone: c.phone,
  matterType: c.matter_type,
  referralSource: c.referral_source,
  status: c.status,
  followUpOn: c.follow_up_on,
  createdAt: c.created_at,
  updatedAt: c.updated_at,
});
