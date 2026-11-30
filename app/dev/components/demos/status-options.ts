import { STATUSES, STATUS_LABEL } from '@/lib/contracts/enums';

export const STATUS_OPTIONS = STATUSES.map((value) => ({
  value,
  label: STATUS_LABEL[value],
}));
