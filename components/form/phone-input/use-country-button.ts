import { useId, useMemo, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { getCountryCallingCode } from 'libphonenumber-js/min';
import type { CountryCode } from 'libphonenumber-js/min';

import { COUNTRIES } from './phone-format';

/** Open state, search, keyboard navigation and choice for the country picker. */
export function useCountryButton(
  country: CountryCode,
  onPick: (c: CountryCode) => void,
) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const list = useId();
  const dial = getCountryCallingCode(country);
  const shown = useMemo(() => {
    const t = q.trim().toLowerCase().replace(/^\+/, '');
    return t
      ? COUNTRIES.filter((c) =>
          `${c.name} ${c.code} ${c.dial}`.toLowerCase().includes(t),
        )
      : COUNTRIES;
  }, [q]);
  const current = shown[Math.min(active, shown.length - 1)];

  const choose = (code: CountryCode) => {
    onPick(code);
    setOpen(false);
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const step = e.key === 'ArrowDown' ? 1 : -1;
      const i = Math.max(0, Math.min(shown.length - 1, active + step));
      setActive(i);
      document.getElementById(`${list}-${shown[i]?.code}`)?.scrollIntoView?.({
        block: 'nearest',
      });
    } else if (e.key === 'Enter' && current) {
      e.preventDefault();
      choose(current.code);
    }
  };
  const onOpenChange = (o: boolean) => {
    setOpen(o);
    setQ('');
    setActive(
      Math.max(
        0,
        COUNTRIES.findIndex((c) => c.code === country),
      ),
    );
  };
  const search = (text: string) => {
    setQ(text);
    setActive(0);
  };

  return {
    open,
    q,
    list,
    dial,
    shown,
    current,
    choose,
    onKey,
    onOpenChange,
    search,
  };
}
