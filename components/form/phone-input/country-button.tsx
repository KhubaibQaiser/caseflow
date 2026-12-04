'use client';

import type { CountryCode } from 'libphonenumber-js/min';
import ChevronDown from 'lucide-react/icons/chevron-down';

import { cn } from '@/utils/cn';

import { Popover, PopoverContent, PopoverTrigger } from '../../ui/popover';
import { useCountryButton } from './use-country-button';

export function CountryButton({
  country,
  onPick,
}: {
  country: CountryCode;
  onPick(c: CountryCode): void;
}) {
  const {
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
  } = useCountryButton(country, onPick);

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`Country code: ${country} +${dial}`}
          aria-haspopup="listbox"
          className="rounded-l-ctl border-control-border bg-surface text-13 text-ink hover:border-ink-2 data-[state=open]:border-accent tnum -mr-px inline-flex h-9 shrink-0 cursor-pointer items-center gap-1 border px-2.5 transition-colors duration-150"
        >
          {country} +{dial}
          <ChevronDown aria-hidden className="text-ink-2 size-3.5" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-72 p-0" aria-label="Choose a country">
        <div className="border-line border-b p-2">
          <input
            role="combobox"
            aria-autocomplete="list"
            aria-expanded
            aria-controls={list}
            aria-activedescendant={current && `${list}-${current.code}`}
            aria-label="Search countries"
            autoComplete="off"
            placeholder="Search countries"
            value={q}
            onChange={(e) => search(e.target.value)}
            onKeyDown={onKey}
            className="rounded-ctl border-control-border bg-surface text-13 text-ink placeholder:text-ink-2 h-9 w-full border px-2.5"
          />
        </div>
        <ul
          id={list}
          role="listbox"
          aria-label="Countries"
          className="m-0 max-h-64 list-none overflow-y-auto p-1"
        >
          {shown.map((c) => (
            // Keys go to the search box (combobox pattern); the options take the mouse.
            // eslint-disable-next-line jsx-a11y/click-events-have-key-events
            <li
              key={c.code}
              id={`${list}-${c.code}`}
              role="option"
              aria-selected={c.code === country}
              onClick={() => choose(c.code)}
              className={cn(
                'rounded-ctl text-13 text-ink flex min-h-8 cursor-pointer items-center justify-between gap-3 px-2.5',
                c.code === current?.code && 'bg-track',
                c.code === country && 'font-semibold',
              )}
            >
              <span className="truncate">{c.name}</span>
              <span className="text-ink-2 tnum shrink-0">+{c.dial}</span>
            </li>
          ))}
          {shown.length === 0 && (
            <li
              role="option"
              aria-disabled="true"
              aria-selected="false"
              className="text-13 text-ink-2 px-2.5 py-2"
            >
              No country found
            </li>
          )}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
