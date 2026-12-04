import { useState } from 'react';

import { DatePicker } from '@/components/form/date-picker/date-picker';
import { Field } from '@/components/form/field';
import { toDateOnly } from '@/lib/dates/date-only';

export function DateDemo() {
  const today = toDateOnly(new Date());
  const [empty, setEmpty] = useState<string | null>(null);
  const [set, setSet] = useState<string | null>('2026-11-20');
  return (
    <div className="grid max-w-3xl gap-3 sm:grid-cols-3">
      <Field id="demo-date-empty" label="Next follow-up" hint="Today or later.">
        <DatePicker
          value={empty}
          onChange={setEmpty}
          min={today}
          label="Next follow-up"
        />
      </Field>
      <Field id="demo-date-set" label="Next follow-up" hint="Today or later.">
        <DatePicker
          value={set}
          onChange={setSet}
          min={today}
          label="Next follow-up"
        />
      </Field>
      <Field
        id="demo-date-invalid"
        label="Next follow-up"
        error="Pick today or a later date."
      >
        <DatePicker
          value="2026-10-05"
          onChange={() => {}}
          min={today}
          label="Next follow-up"
        />
      </Field>
    </div>
  );
}
