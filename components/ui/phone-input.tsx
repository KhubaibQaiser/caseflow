'use client';

import TriangleAlert from 'lucide-react/icons/triangle-alert';

import { CountryButton } from './country-button';
import { Input } from '../form/input';
import { usePhoneInput } from './use-phone-input';

type Props = {
  /** '+<country code><number>', or '' for none. A stored legacy value is shown raw with a warning. */
  value: string;
  onChange(value: string): void;
  onBlur?(): void;
  'aria-describedby'?: string;
  /** For an error that belongs to a group (email or phone) rather than this field. */
  'aria-invalid'?: boolean;
};

/** A country button joined to a phone input that formats as you type. Inside a Field. */
export function PhoneInput({ value, onChange, onBlur, ...rest }: Props) {
  const { field, s, placeholder, edit, pick } = usePhoneInput(
    value,
    onChange,
    rest['aria-describedby'],
  );
  const legacyId = `${field.id}-legacy`;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex">
        <CountryButton country={s.country} onPick={pick} />
        <Input
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          placeholder={placeholder}
          value={s.text}
          onChange={(e) => edit(e.target.value)}
          onBlur={onBlur}
          aria-invalid={field['aria-invalid'] || rest['aria-invalid']}
          aria-describedby={
            [rest['aria-describedby'], s.legacy ? legacyId : undefined]
              .filter(Boolean)
              .join(' ') || undefined
          }
          className="rounded-l-none"
        />
      </div>
      {s.legacy && (
        <p
          id={legacyId}
          className="text-13 text-ink m-0 flex items-start gap-1.5 font-medium"
        >
          <TriangleAlert aria-hidden className="mt-0.5 size-3.5 shrink-0" />
          Check this number
        </p>
      )}
    </div>
  );
}
