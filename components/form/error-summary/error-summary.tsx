'use client';

import type { MouseEvent } from 'react';
import CircleAlert from 'lucide-react/icons/circle-alert';

import { useErrorSummary } from './use-error-summary';

type FieldError = { id: string; label: string; message: string };

type ErrorSummaryProps = {
  errors: FieldError[];
  /** Submit count (e.g. RHF submitCount): each new failed attempt refocuses the summary. */
  attempt?: number;
};

export function ErrorSummary({ errors, attempt }: ErrorSummaryProps) {
  const ref = useErrorSummary(errors.length, attempt);

  if (errors.length === 0) return null;

  // Focus the field and keep its label in view (a plain fragment jump hides it under the top edge).
  const jump = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
    const target = document.getElementById(id);
    if (!target) return;
    event.preventDefault();
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: 'center' });
  };

  const count = errors.length;
  return (
    <div
      ref={ref}
      role="alert"
      tabIndex={-1}
      className="rounded-ctl bg-overdue-bg text-13 text-overdue flex items-start gap-2.5 px-3 py-2.5"
    >
      <CircleAlert aria-hidden className="mt-px size-4 shrink-0" />
      <div>
        <p className="m-0 font-semibold">
          {count === 1
            ? '1 field needs attention.'
            : `${count} fields need attention.`}
        </p>
        <ul className="m-0 mt-1 flex list-none flex-col gap-0.5 p-0">
          {errors.map((error) => (
            <li key={error.id}>
              <a
                href={`#${error.id}`}
                onClick={(event) => jump(event, error.id)}
                className="text-overdue inline-flex min-h-6 items-center underline underline-offset-2"
              >
                {error.label}: {error.message}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
