'use client';

import { lazy, Suspense } from 'react';
import { Controller } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { DatePicker } from '@/components/form/date-picker/date-picker';
import { Field } from '@/components/form/field';
import { ErrorSummary } from '@/components/form/error-summary/error-summary';
import { Input } from '@/components/form/input';
import { PhoneInput } from '@/components/form/phone-input/phone-input';
import { Segmented } from '@/components/form/segmented';
import { Textarea } from '@/components/form/textarea';
import { ErrorText } from '@/components/form/error-text';
import type { ContactDetail } from '@/lib/contracts/contact';
import {
  MATTER_TYPE_LABEL,
  MATTER_TYPES,
  REFERRAL_SOURCE_LABEL,
  REFERRAL_SOURCES,
  STATUS_LABEL,
  STATUSES,
  asStatus,
} from '@/lib/contracts/enums';

import { ConflictBanner } from './conflict-banner';
import { SaveFailedBanner } from './save-failed-banner';
import type { SubmitContact } from './contact-form-values';
import { Legend } from '../../../../components/form/legend';
import { NativeSelect } from '../../../../components/form/native-select';
import { useContactForm } from './use-contact-form';
import { useContactLeave } from './use-contact-leave';
import { useContactSave } from './use-contact-save';

const DiscardDialog = lazy(() =>
  import('./discard-dialog').then((m) => ({ default: m.DiscardDialog })),
);

type Props = {
  mode: 'create' | 'edit';
  initial?: ContactDetail;
  /** Today in the viewer's time zone, 'YYYY-MM-DD'. */
  today: string;
  onSubmit: SubmitContact;
};

const fieldset =
  'rounded-surface border-line bg-surface m-0 flex min-w-0 flex-col gap-3 border px-4 pt-3 pb-4';

export function ContactFormBody({ mode, initial, today, onSubmit }: Props) {
  const {
    form,
    stamp,
    isDirty,
    status,
    followUpOn,
    summary,
    err,
    contactMethodError,
    report,
    summaryErrors,
    attempt,
    reloadLatest,
  } = useContactForm({ mode, initial, today });
  const { register, control, setValue } = form;
  const { leaving, markLeaving, leaveTo, cancel, discard, closeDialog } =
    useContactLeave(isDirty, initial ? `/contacts/${initial.id}` : '/contacts');
  const { banner, clearBanner, saving, refreshing, run } = useContactSave({
    mode,
    initial,
    form,
    stamp,
    report,
    markLeaving,
    onSubmit,
  });

  const pending = saving || leaving;
  return (
    <>
      <form
        noValidate
        aria-label={mode === 'create' ? 'New contact' : 'Edit contact'}
        onSubmit={(event) => {
          event.preventDefault();
          void run();
        }}
        className="flex max-w-3xl flex-col gap-3.5"
      >
        <ErrorSummary errors={summaryErrors} attempt={attempt} />
        {banner?.kind === 'conflict' && (
          <ConflictBanner
            busy={refreshing || saving}
            onReload={() => {
              reloadLatest();
              clearBanner();
            }}
          />
        )}
        {banner?.kind === 'failed' && (
          <SaveFailedBanner
            message={banner.message}
            onRetry={banner.retry ? () => void run() : undefined}
          />
        )}

        <fieldset className={fieldset}>
          <Legend>Person</Legend>
          <Field
            id="fullName"
            label="Full name"
            required
            error={err('fullName')}
          >
            <Input
              {...register('fullName')}
              autoComplete="off"
              placeholder="e.g. Marisol Ortega"
            />
          </Field>
          <div
            id="contactMethod"
            role="group"
            aria-label="Email or phone"
            tabIndex={contactMethodError ? -1 : undefined}
            aria-describedby={
              contactMethodError ? 'contactMethod-error' : undefined
            }
            className="grid gap-3 outline-none sm:grid-cols-2"
          >
            <Field
              id="email"
              label="Email"
              requiredNote="required if no phone"
              error={err('email')}
            >
              <Input
                {...register('email')}
                type="email"
                autoComplete="off"
                placeholder="name@example.com"
                aria-invalid={
                  !!(err('email') || contactMethodError) || undefined
                }
                aria-describedby={
                  contactMethodError ? 'contactMethod-error' : undefined
                }
              />
            </Field>
            <Field
              id="phone"
              label="Phone"
              requiredNote="required if no email"
              error={err('phone')}
            >
              <Controller
                control={control}
                name="phone"
                render={({ field }) => (
                  <PhoneInput
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    aria-invalid={!!contactMethodError || undefined}
                    aria-describedby={
                      contactMethodError ? 'contactMethod-error' : undefined
                    }
                  />
                )}
              />
            </Field>
            {contactMethodError && (
              <div className="sm:col-span-2">
                <ErrorText id="contactMethod-error">
                  {contactMethodError}
                </ErrorText>
              </div>
            )}
          </div>
        </fieldset>

        <fieldset className={fieldset}>
          <Legend>Matter</Legend>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field
              id="matterType"
              label="Matter type"
              required
              error={err('matterType')}
            >
              <NativeSelect {...register('matterType')}>
                <option value="">Choose a matter type</option>
                {MATTER_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {MATTER_TYPE_LABEL[t]}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field
              id="referralSource"
              label="Referral source"
              error={err('referralSource')}
            >
              <NativeSelect {...register('referralSource')}>
                <option value="">Not set</option>
                {REFERRAL_SOURCES.map((s) => (
                  <option key={s} value={s}>
                    {REFERRAL_SOURCE_LABEL[s]}
                  </option>
                ))}
              </NativeSelect>
            </Field>
          </div>
          <Field id="summary" label="Matter summary" error={err('summary')}>
            <Textarea
              {...register('summary')}
              value={summary}
              maxLength={1000}
              counterFrom={0}
              placeholder="What happened, key dates, what they want from the firm."
            />
          </Field>
        </fieldset>

        <fieldset className={fieldset}>
          <Legend>Intake</Legend>
          <div className="grid items-start gap-3 sm:grid-cols-2">
            <Segmented
              name="status"
              label="Status"
              error={err('status')}
              options={STATUSES.map((s) => ({
                value: s,
                label: STATUS_LABEL[s],
              }))}
              value={status}
              onValueChange={(v) => {
                const next = asStatus(v);
                if (next) setValue('status', next, { shouldDirty: true });
              }}
            />
            <Field
              id="followUpOn"
              label="Next follow-up"
              error={err('followUpOn')}
              hint={
                initial?.followUpOn && initial.followUpOn < today
                  ? 'Today or later, or keep the current date.'
                  : 'Today or later.'
              }
            >
              <DatePicker
                label="Next follow-up"
                min={today}
                value={followUpOn}
                onChange={(v) =>
                  setValue('followUpOn', v, {
                    shouldDirty: true,
                    shouldTouch: true,
                    shouldValidate: true,
                  })
                }
              />
            </Field>
          </div>
        </fieldset>

        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={cancel}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            pending={pending}
            pendingLabel="Saving…"
          >
            Save contact
          </Button>
        </div>
      </form>
      {leaveTo !== null && (
        <Suspense fallback={null}>
          <DiscardDialog onDiscard={discard} onClose={closeDialog} />
        </Suspense>
      )}
    </>
  );
}
