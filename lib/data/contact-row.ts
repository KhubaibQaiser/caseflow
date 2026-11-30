import 'server-only';
import { z } from 'zod';
import { StatusSchema } from '@/lib/contracts/status-schema';

// A contact as the database returns it. The single source of the snake_case shape.
export const DbContactSchema = z.object({
  id: z.string(),
  full_name: z.string(),
  email: z.string().nullable(),
  phone: z.string().nullable(),
  matter_type: z.string(),
  referral_source: z.string().nullable(),
  status: StatusSchema,
  follow_up_on: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});
export type DbContact = z.infer<typeof DbContactSchema>;

type DbContactKey = keyof DbContact;
type Row = Record<DbContactKey, unknown> | Record<string, unknown>;

type ContactFields<T extends Row> = {
  id: T['id'];
  fullName: T['full_name'];
  email: T['email'];
  phone: T['phone'];
  matterType: T['matter_type'];
  referralSource: T['referral_source'];
  status: T['status'];
  followUpOn: T['follow_up_on'];
  createdAt: T['created_at'];
  updatedAt: T['updated_at'];
};

// The one place a database row becomes camelCase. Generic so an untyped record (an RPC row) maps
// as unknown and a typed row keeps its field types. Callers validate the result.
export const contactFields = <T extends Row>(c: T): ContactFields<T> => ({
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
