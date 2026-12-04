import {
  AsYouType,
  getCountries,
  getCountryCallingCode,
  parsePhoneNumberFromString,
} from 'libphonenumber-js/min';
import type { CountryCode } from 'libphonenumber-js/min';

export const digits = (s: string) => s.replace(/\D/g, '');

export const COUNTRIES = (() => {
  const names = new Intl.DisplayNames(['en'], { type: 'region' });
  return getCountries()
    .map((code) => ({
      code,
      name: names.of(code) ?? code,
      dial: getCountryCallingCode(code),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
})();

function localeCountry(): CountryCode {
  try {
    const region = new Intl.Locale(navigator.language).region;
    const hit = COUNTRIES.find((c) => c.code === region);
    if (hit) return hit.code;
  } catch {
    // An unknown locale falls through to US.
  }
  return 'US';
}

export const US_EXAMPLE = '(201) 555-0123';

export type PhoneState = {
  country: CountryCode;
  text: string;
  /** A stored value we cannot parse, shown as typed until edited. */
  legacy: boolean;
  /** The last value we reported or received; a different `value` prop is an outside change. */
  sent: string;
};

export function initPhoneState(value: string): PhoneState {
  if (!value)
    return { country: localeCountry(), text: '', legacy: false, sent: value };
  const p = parsePhoneNumberFromString(value);
  if (p?.isValid() && p.country)
    return {
      country: p.country,
      text: p.formatNational(),
      legacy: false,
      sent: value,
    };
  return { country: localeCountry(), text: value, legacy: true, sent: value };
}

// '+<country code><number>' for the form; '' when nothing is typed.
export function toValue(country: CountryCode, text: string): string {
  const d = digits(text);
  if (!d) return '';
  if (text.trim().startsWith('+')) return `+${d}`;
  const a = new AsYouType(country);
  a.input(text);
  return a.getNumber()?.number ?? `+${getCountryCallingCode(country)}${d}`;
}
