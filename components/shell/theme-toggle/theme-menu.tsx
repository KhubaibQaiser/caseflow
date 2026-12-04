'use client';

import Monitor from 'lucide-react/icons/monitor';

import {
  DropdownMenu,
  DropdownMenuRadioGroup,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu/dropdown-menu';
import { DropdownMenuContent } from '@/components/ui/dropdown-menu/dropdown-menu-content';
import { DropdownMenuLabel } from '@/components/ui/dropdown-menu/dropdown-menu-label';
import { DropdownMenuRadioItem } from '@/components/ui/dropdown-menu/dropdown-menu-radio-item';
import { LazyTooltip } from '@/components/ui/tooltip/lazy-tooltip';
import { ThemeSchema, themeAttr, themeCookie } from '@/lib/theme';
import { type Theme } from '@/lib/theme-label';

import { ThemeButton } from './theme-button';
import { notify } from './theme-store';

function apply(theme: Theme) {
  document.cookie = themeCookie(theme, location.protocol === 'https:');
  const attr = themeAttr(theme);
  if (attr) document.documentElement.dataset.theme = attr;
  else delete document.documentElement.dataset.theme;
  notify();
}

/** Radix menu + floating-ui: loaded lazily by ThemeToggle, so it stays out of every page's first load. */
export function ThemeMenu({
  theme,
  label,
  className,
  defaultOpen = false,
}: {
  theme: Theme;
  label: string;
  className?: string;
  /** Set when the stand-in was clicked while this code was loading. */
  defaultOpen?: boolean;
}) {
  return (
    <DropdownMenu defaultOpen={defaultOpen}>
      <LazyTooltip content={label}>
        <DropdownMenuTrigger asChild>
          <ThemeButton label={label} className={className} />
        </DropdownMenuTrigger>
      </LazyTooltip>
      <DropdownMenuContent align="end" className="min-w-40">
        <DropdownMenuLabel>Theme</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={theme}
          onValueChange={(v) => {
            const r = ThemeSchema.safeParse(v);
            if (r.success) apply(r.data);
          }}
        >
          <DropdownMenuRadioItem value="system" className="max-md:min-h-11">
            <Monitor aria-hidden className="text-ink-2 size-3.5" />
            System
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="light" className="max-md:min-h-11">
            Light
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="dark" className="max-md:min-h-11">
            Dark
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
