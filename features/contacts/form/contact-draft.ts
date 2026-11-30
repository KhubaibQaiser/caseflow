import '@/lib/contracts/zod-config';
import { z } from 'zod';

import { STATUSES } from '@/lib/contracts/enums';

// What survives a session expiry in history.state: the typed values plus the stamp they were made against.
export const DraftSchema = z.object({
  mode: z.enum(['create', 'edit']),
  id: z.string().nullable(),
  values: z.object({
    fullName: z.string(),
    email: z.string(),
    phone: z.string(),
    matterType: z.string(),
    referralSource: z.string(),
    status: z.enum(STATUSES),
    followUpOn: z.string().nullable(),
    summary: z.string(),
  }),
  stamp: z.string(),
});
