import type { ReactNode } from 'react';

export function DetailsRow({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <>
      <dt className="text-ink-2">{label}</dt>
      <dd className="m-0 min-w-0">{children}</dd>
    </>
  );
}
