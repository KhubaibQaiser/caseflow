import { DatePicker } from '@/components/form/date-picker/date-picker';
import { Field } from '@/components/form/field';

export function DateRange({
  idPrefix,
  from,
  to,
  error,
  onFrom,
  onTo,
}: {
  idPrefix: string;
  from: string | null;
  to: string | null;
  error?: string;
  onFrom(v: string | null): void;
  onTo(v: string | null): void;
}) {
  return (
    <div className="flex flex-col gap-2.5">
      <Field id={`${idPrefix}-from`} label="From">
        <DatePicker label="From" value={from} onChange={onFrom} />
      </Field>
      <Field id={`${idPrefix}-to`} label="To" error={error}>
        <DatePicker
          label="To"
          value={to}
          onChange={onTo}
          min={from ?? undefined}
        />
      </Field>
    </div>
  );
}
