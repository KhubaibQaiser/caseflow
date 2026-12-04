import { useEffect, useState } from 'react';
import { AsYouType, getExampleNumber } from 'libphonenumber-js/min';
import type { CountryCode, Examples } from 'libphonenumber-js/min';

import { US_EXAMPLE, digits, initPhoneState, toValue } from './phone-format';
import { useFieldControl } from '../form/use-field-control';

/** State, formatting and the lazy example number for a PhoneInput inside a Field. */
export function usePhoneInput(
  value: string,
  onChange: (value: string) => void,
  describedBy?: string,
) {
  const field = useFieldControl(describedBy);
  const [s, setS] = useState(() => initPhoneState(value));
  if (value !== s.sent) setS(initPhoneState(value));

  // The examples file loads on demand, so it stays out of the first-load JS. No example: no placeholder, never a wrong country's.
  const [examples, setExamples] = useState<Examples>();
  useEffect(() => {
    void import('libphonenumber-js/mobile/examples').then((m) =>
      setExamples(m.default),
    );
  }, []);
  const placeholder = examples
    ? (getExampleNumber(s.country, examples)?.formatNational() ?? '')
    : US_EXAMPLE;

  const edit = (raw: string) => {
    let { country } = s;
    let text = raw;
    if (raw.trim().startsWith('+')) {
      // A pasted international number picks its own country.
      const a = new AsYouType();
      a.input(raw);
      const found = a.getCountry();
      if (found) {
        country = found;
        text = a.getNumber()?.formatNational() ?? raw;
      }
    } else if (digits(raw).length > digits(s.text).length) {
      text = new AsYouType(country).input(raw);
    } // Deleting keeps the text as typed, so a separator never grows back under the caret.
    const next = toValue(country, text);
    setS({ country, text, legacy: false, sent: next });
    onChange(next);
  };

  const pick = (country: CountryCode) => {
    const text = new AsYouType(country).input(digits(s.text));
    const next = toValue(country, text);
    setS({ country, text, legacy: false, sent: next });
    onChange(next);
  };

  return { field, s, placeholder, edit, pick };
}
