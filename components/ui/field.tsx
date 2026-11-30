'use client';

import type { ReactNode } from 'react';

import { ErrorText } from './error-text';
import { FieldContext } from './use-field-control';

type FieldProps = {
  id: string;
  label: string;
  required?: boolean;
  /** A note in the required slot when the rule is conditional (e.g. "required if no phone"); does not set aria-required. */
  requiredNote?: string;
  hint?: ReactNode;
  error?: string;
  children: ReactNode;
};

export function Field({
  id,
  label,
  required = false,
  requiredNote,
  hint,
  error,
  children,
}: FieldProps) {
  const errorId = error ? `${id}-error` : undefined;
  const hintId = hint ? `${id}-hint` : undefined;
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-13 text-ink font-semibold">
        {label}
        {(required || requiredNote) && (
          <span
            aria-hidden="true"
            className="text-ink-2 ml-1.5 text-xs font-medium"
          >
            {required ? 'required' : requiredNote}
          </span>
        )}
      </label>
      <FieldContext value={{ id, describedBy, invalid: !!error, required }}>
        {children}
      </FieldContext>
      {error && errorId && <ErrorText id={errorId}>{error}</ErrorText>}
      {hint && (
        <p id={hintId} className="text-ink-2 m-0 text-xs">
          {hint}
        </p>
      )}
    </div>
  );
}

export { ErrorSummary } from './error-summary';
export { useFieldControl } from './use-field-control';
