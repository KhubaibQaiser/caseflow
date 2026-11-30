import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  ContactRowSchema,
  NoteSchema,
  type ContactInput,
  type ContactRow,
  type Note,
} from '@/lib/contracts/contact';
import type { Status } from '@/lib/contracts/enums';
import type { RichDoc } from '@/lib/contracts/rich-text';
import type { Role } from '@/lib/contracts/permissions';
import {
  fail,
  FORBIDDEN_MESSAGE,
  CONTACT_GONE_MESSAGE,
  ok,
  SERVER_ERROR_MESSAGE,
  UNAUTHORIZED_MESSAGE,
  type Result,
} from '@/lib/contracts/result';
import { urgencyOf } from '@/lib/dates/urgency';
import { logger } from '@/lib/logger';
import type { Database } from '@/lib/supabase/database.types';
import { contactFields, type DbContact } from './contact-row';

type Db = SupabaseClient<Database>;
type PgError = { code?: string; message?: string };

// Paths and issue codes only: an issue's message can echo the value.
function logInvalid(
  operation: string,
  error: { issues: { path: PropertyKey[]; code: string }[] },
) {
  logger.error(
    operation,
    error.issues
      .map((i) => `${i.path.map(String).join('.')}:${i.code}`)
      .join(', '),
  );
}

// The message never carries row data.
function mapError(e: PgError): Result<never> {
  switch (e.code) {
    case '42501':
      return fail('forbidden', FORBIDDEN_MESSAGE);
    case '23514':
      return fail('validation', 'Check the values and try again.');
    case 'PGRST301': // JWT expired
      return fail('unauthorized', UNAUTHORIZED_MESSAGE);
    case '22P02': // malformed uuid
      return fail('not_found', CONTACT_GONE_MESSAGE);
    default:
      // Code and message only: details and hint can hold row values. A data exception (class 22)
      // echoes the offending value in its message, so that class logs the code alone.
      logger.error(
        'run database query',
        e.code?.startsWith('22') ? undefined : e.message,
        { code: e.code },
      );
      return fail('server', SERVER_ERROR_MESSAGE);
  }
}

const COLS =
  'id, full_name, email, phone, matter_type, referral_source, status, follow_up_on, created_at, updated_at';

function toRow(r: DbContact, today: string): Result<ContactRow> {
  const p = ContactRowSchema.safeParse({
    ...contactFields(r),
    ...urgencyOf(r.status, r.follow_up_on, today),
  });
  if (p.success) return ok(p.data);
  logInvalid('read updated contact', p.error);
  return fail('server', SERVER_ERROR_MESSAGE);
}

const toColumns = (i: ContactInput) => ({
  full_name: i.fullName,
  email: i.email,
  phone: i.phone,
  matter_type: i.matterType,
  referral_source: i.referralSource,
  status: i.status,
  follow_up_on: i.followUpOn,
  summary: i.summary,
});

export async function insertContact(
  db: Db,
  input: ContactInput,
): Promise<Result<{ id: string }>> {
  const { data, error } = await db
    .from('contacts')
    .insert(toColumns(input))
    .select('id')
    .single();
  return error ? mapError(error) : ok({ id: data.id });
}

// The columns the edit paths need. A fixed list keeps the query typed.
type LiveContact = Pick<
  Database['public']['Tables']['contacts']['Row'],
  'follow_up_on' | 'phone' | 'updated_at'
>;

// One live contact; a missing or deleted row is not_found.
export async function getLiveContact(
  db: Db,
  id: string,
): Promise<Result<LiveContact>> {
  const { data, error } = await db
    .from('contacts')
    .select('follow_up_on, phone, updated_at')
    .eq('id', id)
    .is('deleted_at', null)
    .maybeSingle();
  if (error) return mapError(error);
  return data ? ok(data) : fail('not_found', CONTACT_GONE_MESSAGE);
}

// 0 rows: the row is missing, the viewer may not write, or someone changed it first.
async function explainEmptyUpdate(
  db: Db,
  id: string,
  expectedUpdatedAt?: string,
): Promise<Result<never>> {
  const r = await getLiveContact(db, id);
  if (!r.ok) return r;
  const data = r.data;
  if (
    expectedUpdatedAt !== undefined &&
    Date.parse(data.updated_at) !== Date.parse(expectedUpdatedAt)
  )
    return fail('conflict', 'This contact was changed since you opened it.');
  return fail('forbidden', FORBIDDEN_MESSAGE);
}

async function patch(
  db: Db,
  id: string,
  values: Database['public']['Tables']['contacts']['Update'],
  today: string,
  expectedUpdatedAt?: string,
): Promise<Result<ContactRow>> {
  let q = db
    .from('contacts')
    .update(values)
    .eq('id', id)
    .is('deleted_at', null);
  if (expectedUpdatedAt !== undefined)
    q = q.eq('updated_at', expectedUpdatedAt);
  const { data, error } = await q.select(COLS).maybeSingle();
  if (error) return mapError(error);
  if (!data) return explainEmptyUpdate(db, id, expectedUpdatedAt);
  return toRow(data, today);
}

export const updateContact = (
  db: Db,
  id: string,
  input: ContactInput,
  expectedUpdatedAt: string,
  today: string,
) => patch(db, id, toColumns(input), today, expectedUpdatedAt);

export const setStatus = (db: Db, id: string, status: Status, today: string) =>
  patch(db, id, { status }, today);

export const setFollowUp = (
  db: Db,
  id: string,
  followUpOn: string | null,
  today: string,
) => patch(db, id, { follow_up_on: followUpOn }, today);

export async function insertNote(
  db: Db,
  contactId: string,
  note: { body: string; bodyJson: RichDoc },
  author: { id: string; displayName: string; role: Role },
): Promise<Result<Note>> {
  const { data, error } = await db
    .from('notes')
    .insert({
      contact_id: contactId,
      body: note.body,
      body_json: note.bodyJson,
      author_id: author.id,
    })
    .select('id, body, body_json, created_at')
    .single();
  if (error)
    // 23503: the contact id does not exist
    return error.code === '23503'
      ? fail('not_found', CONTACT_GONE_MESSAGE)
      : mapError(error);
  const p = NoteSchema.safeParse({
    id: data.id,
    body: data.body,
    bodyJson: data.body_json,
    createdAt: data.created_at,
    author: { name: author.displayName, role: author.role },
  });
  if (p.success) return ok(p.data);
  logInvalid('read saved note', p.error);
  return fail('server', SERVER_ERROR_MESSAGE);
}
