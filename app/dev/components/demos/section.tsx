import type { ReactNode } from 'react';

export function Section({
  title,
  note,
  children,
}: {
  title: string;
  note?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-surface border-line bg-surface flex flex-col gap-3 border px-4 py-3.5">
      <header>
        <h2 className="text-13 text-ink m-0 font-semibold">{title}</h2>
        {note && <p className="text-ink-2 m-0 mt-0.5 text-xs">{note}</p>}
      </header>
      {children}
    </section>
  );
}
