import { useState } from 'react';
import type { FormEvent } from 'react';

import { Button } from '@/components/ui/button';
import { ErrorText } from '@/components/form/error-text';
import { Field } from '@/components/form/field';
import { ErrorSummary } from '@/components/form/error-summary/error-summary';
import { Input } from '@/components/form/input';
import { Segmented } from '@/components/form/segmented';
import { Textarea } from '@/components/form/textarea';

import { STATUS_OPTIONS } from './status-options';

export function FormDemo() {
  const [attempt, setAttempt] = useState(0);
  const [errors, setErrors] = useState<
    { id: string; label: string; message: string }[]
  >([]);
  const errorFor = (id: string) => errors.find((e) => e.id === id)?.message;
  const contactError = errorFor('demo-email');
  // One error covers the Email | Phone pair: both inputs point at it.
  const contactProps = contactError
    ? { 'aria-invalid': true, 'aria-describedby': 'demo-contact-error' }
    : {};

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const filled = (key: string) => String(data.get(key) ?? '').trim() !== '';
    const next = [];
    if (!filled('name'))
      next.push({
        id: 'demo-name',
        label: 'Full name',
        message: 'Enter a full name.',
      });
    if (!filled('email') && !filled('phone'))
      next.push({
        id: 'demo-email',
        label: 'Email or phone',
        message:
          "Add an email or a phone number. Intake can't follow up without one.",
      });
    setErrors(next);
    setAttempt((n) => n + 1);
  };

  return (
    <form
      noValidate
      onSubmit={onSubmit}
      className="flex max-w-3xl flex-col gap-3"
    >
      <ErrorSummary errors={errors} attempt={attempt} />
      <Field
        id="demo-name"
        label="Full name"
        required
        error={errorFor('demo-name')}
      >
        <Input name="name" placeholder="e.g. Marisol Ortega" />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field id="demo-email" label="Email">
          <Input
            name="email"
            type="email"
            placeholder="name@example.com"
            {...contactProps}
          />
        </Field>
        <Field id="demo-phone" label="Phone">
          <Input
            name="phone"
            type="tel"
            placeholder="(512) 555-0100"
            {...contactProps}
          />
        </Field>
        {contactError && (
          <div className="sm:col-span-2">
            <ErrorText id="demo-contact-error">{contactError}</ErrorText>
          </div>
        )}
      </div>
      <Field id="demo-summary-form" label="Matter summary">
        <Textarea
          name="summary"
          maxLength={1000}
          counterFrom={0}
          placeholder="What happened, key dates, what they want from the firm."
        />
      </Field>
      <Segmented
        id="demo-form-status"
        label="Status"
        name="status"
        options={STATUS_OPTIONS}
        defaultValue="lead"
      />
      <div className="flex justify-end gap-2">
        <Button variant="ghost" type="reset" onClick={() => setErrors([])}>
          Cancel
        </Button>
        <Button variant="primary" type="submit">
          Save contact
        </Button>
      </div>
    </form>
  );
}
