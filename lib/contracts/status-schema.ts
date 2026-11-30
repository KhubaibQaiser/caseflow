import './zod-config';
import { z } from 'zod';

import { STATUSES } from './enums';

/** Lead, Active or Closed. Lives apart from `enums.ts`, which client code imports without Zod. */
export const StatusSchema = z.enum(STATUSES);
