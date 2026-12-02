import type { Status } from '@/lib/contracts/enums';
import type { Role } from '@/lib/contracts/permissions';

/** Every analytics event and the shape of its properties. Properties are ids, codes, counts and booleans, never contact data. */
export type AnalyticsEvents = {
  signed_in: { role: Role };
  signed_out: { role: Role };
  session_expired: { role: Role };
  sign_in_failed: { code: string; status: number | null };
  list_searched: { queryLength: number; resultCount: number };
  filters_applied: {
    groups: string[];
    valueCount: number;
    resultCount: number;
  };
  sort_changed: { key: string; direction: 'asc' | 'desc' };
  page_changed: { page: number; pageSize: number };
  quick_view_used: { view: string };
  contact_created: {
    status: Status;
    hasEmail: boolean;
    hasPhone: boolean;
    hasFollowUp: boolean;
  };
  contact_updated: {
    status: Status;
    hasEmail: boolean;
    hasPhone: boolean;
    hasFollowUp: boolean;
  };
  edit_conflict_shown: Record<string, never>;
  follow_up_rescheduled: { daysFromToday: number; wasOverdue: boolean };
  note_added: { characterCount: number; hasFormatting: boolean };
  contact_moved: {
    from: Status;
    to: Status;
    by: 'menu' | 'drag';
    input: 'pointer' | 'keyboard';
  };
  move_failed: { from: Status; to: Status; code: string };
  move_retried: { from: Status; to: Status };
  viewer_blocked: { action: string };
  warning_logged: { operation: string };
};

export type EventName = keyof AnalyticsEvents;
