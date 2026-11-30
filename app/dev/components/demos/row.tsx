import type { ReactNode } from 'react';

export function Row({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="sm:grid-cols-gallery-label grid gap-2 sm:items-center">
      <span className="text-ink-2 text-xs font-semibold">{label}</span>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}
