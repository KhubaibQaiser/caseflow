import { createContext, useContext } from 'react';

export type FieldState = {
  id: string;
  describedBy?: string;
  invalid: boolean;
  required: boolean;
};

export const FieldContext = createContext<FieldState | null>(null);

/** Control props supplied by the surrounding Field (id, aria-*). */
export function useFieldControl(describedBy?: string) {
  const field = useContext(FieldContext);
  const ids = [field?.describedBy, describedBy].filter(Boolean).join(' ');
  return {
    id: field?.id,
    'aria-invalid': field?.invalid || undefined,
    'aria-required': field?.required || undefined,
    'aria-describedby': ids || undefined,
  };
}
