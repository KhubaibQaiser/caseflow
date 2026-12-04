'use client';

import { useState } from 'react';
import ChevronDown from 'lucide-react/icons/chevron-down';
import Columns3 from 'lucide-react/icons/columns-3';
import Ellipsis from 'lucide-react/icons/ellipsis';
import Plus from 'lucide-react/icons/plus';
import Search from 'lucide-react/icons/search';
import Users from 'lucide-react/icons/users';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/form/choice/checkbox';
import { CheckboxGroup } from '@/components/form/choice/checkbox-group';
import { Chip } from '@/components/ui/chip';
import {
  DropdownMenu,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu/dropdown-menu';
import { DropdownMenuContent } from '@/components/ui/dropdown-menu/dropdown-menu-content';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu/dropdown-menu-item';
import { EmptyState } from '@/components/ui/state-shell/empty-state';
import { ErrorState } from '@/components/ui/state-shell/error-state';
import { Field } from '@/components/form/field';
import { Input } from '@/components/form/input';
import { StatusPill } from '@/components/ui/pill/status-pill';
import { UrgencyPill } from '@/components/ui/pill/urgency-pill';
import { RadioGroup } from '@/components/form/choice/radio-group';
import { Segmented } from '@/components/form/segmented';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/form/textarea';
import { toast } from '@/components/ui/toaster';
import { LazyTooltip } from '@/components/ui/tooltip/lazy-tooltip';
import { STATUS_OPTIONS } from './demos/status-options';
import { VIEWER_REASON } from './demos/viewer-reason';
import { Section } from './demos/section';
import { Row } from './demos/row';
import { PendingDemo } from './demos/pending-demo';
import { FiltersButton } from './demos/filters-button';
import { FormDemo } from './demos/form-demo';
import { MoveMenu } from './demos/move-menu';
import { DateDemo } from './demos/date-demo';
import { RescheduleDemo } from './demos/reschedule-demo';
import { SheetDemo } from './demos/sheet-demo';
import { DiscardDialog } from './demos/discard-dialog';

const LONG_SUMMARY =
  'Rear-ended at a stop light on I-35 near the Riverside exit on October 2. ' +
  'Went to urgent care the same evening for neck and lower back pain, then two ' +
  'follow-up visits with a physical therapist. The other driver was cited at the ' +
  'scene. Their insurer has called twice asking for a recorded statement; she has ' +
  'not given one. Missed nine shifts at work so far and has pay stubs for all of ' +
  'them. Wants to know whether the firm will take the case on contingency and what ' +
  'to say if the insurer calls again. Prefers calls after 5pm. Spanish is fine. ' +
  'Her sister referred her after a past matter with the firm in 2023. ' +
  "Has photos of both cars, the police report number and the other driver's " +
  'insurance card. No prior injuries to the neck or back. Asked whether the ' +
  'urgent care bill should go through her own health plan for now.';

const FOLLOW_UP_WINDOWS = [
  { value: 'any', label: 'Any' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'dueToday', label: 'Due today' },
  { value: 'next7Days', label: 'Due this week' },
  { value: 'none', label: 'No follow-up set', disabled: true },
];

export function Gallery() {
  const [chips, setChips] = useState([
    { label: 'Status', value: 'Lead, Active' },
    { label: 'Matter type', value: 'Family' },
    { label: 'Follow-up', value: 'Overdue' },
  ]);
  const [status, setStatus] = useState('lead');

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-6 sm:px-6">
      <header>
        <h1 className="m-0 text-2xl font-semibold tracking-tight">
          Components
        </h1>
        <p className="text-13 text-ink-2 m-0 mt-1">
          Every primitive in every state. Hover, press and Tab through each row
          for the interactive states. Not reachable in production.
        </p>
      </header>

      <Section
        title="Button"
        note="Primary, ghost and link, in md, sm and icon."
      >
        <Row label="Default">
          <Button variant="primary">New contact</Button>
          <Button variant="ghost">Filters</Button>
          <Button variant="link">Clear all</Button>
        </Row>
        <Row label="Small">
          <Button variant="primary" size="sm">
            Add note
          </Button>
          <Button variant="ghost" size="sm">
            Move to…
          </Button>
        </Row>
        <Row label="With icon">
          <Button variant="primary">
            <Plus aria-hidden className="size-4" />
            New contact
          </Button>
          <Button variant="ghost">
            Move to…
            <ChevronDown aria-hidden className="size-4" />
          </Button>
          <Button variant="ghost" size="icon" aria-label="More actions">
            <Ellipsis aria-hidden className="size-4" />
          </Button>
        </Row>
        <Row label="Open">
          <FiltersButton initialOpen={false} />
          <FiltersButton initialOpen />
          <span className="text-ink-2 text-xs">
            aria-expanded; click to toggle.
          </span>
        </Row>
        <Row label="Pending">
          <Button variant="primary" pending pendingLabel="Signing in…">
            Sign in
          </Button>
          <Button variant="ghost" pending>
            Apply
          </Button>
          <PendingDemo />
        </Row>
        <Row label="Disabled">
          <Button variant="primary" disabled>
            Save contact
          </Button>
          <Button variant="ghost" disabledReason={VIEWER_REASON}>
            Edit
          </Button>
          <span className="text-ink-2 text-xs">
            Edit stays focusable. Hover, focus or tap it for the reason.
          </span>
        </Row>
      </Section>

      <Section
        title="Field, input and textarea"
        note="Submit empty to see inline errors and the summary take focus."
      >
        <FormDemo />
        <div className="grid max-w-3xl gap-3 sm:grid-cols-2">
          <Field id="demo-phone-hint" label="Phone" hint="Any format works.">
            <Input type="tel" defaultValue="(512) 555-0100" />
          </Field>
          <Field id="demo-locked" label="Workspace">
            <Input disabled defaultValue="Intake team" />
          </Field>
          <Field
            id="demo-summary"
            label="Matter summary"
            hint="Counter appears past 800 characters."
          >
            <Textarea maxLength={1000} defaultValue={LONG_SUMMARY} rows={5} />
          </Field>
          <Field
            id="demo-summary-invalid"
            label="Note"
            required
            error="Write a note before saving."
          >
            <Textarea maxLength={2000} />
          </Field>
        </div>
      </Section>

      <Section
        title="Checkbox, radio group and segmented"
        note="Second row: invalid. The error marks the group and every unchecked option."
      >
        <div className="grid gap-6 sm:grid-cols-3">
          <CheckboxGroup id="demo-matter" legend="Matter type">
            <Checkbox label="Personal injury" count={412} defaultChecked />
            <Checkbox label="Family" count={398} defaultChecked />
            <Checkbox label="Immigration" count={387} />
            <Checkbox label="Criminal defense" count={0} disabled />
          </CheckboxGroup>
          <RadioGroup
            legend="Follow-up"
            name="demo-follow-up"
            options={FOLLOW_UP_WINDOWS}
            defaultValue="any"
          />
          <div className="flex flex-col gap-4">
            <Segmented
              label="Status"
              name="demo-status"
              options={STATUS_OPTIONS}
              value={status}
              onValueChange={setStatus}
            />
            <Segmented
              label="Pipeline column"
              name="demo-column"
              options={[
                { value: 'lead', label: 'Lead', count: 642 },
                { value: 'active', label: 'Active', count: 642 },
                {
                  value: 'closed',
                  label: 'Closed',
                  count: 1153,
                  disabled: true,
                },
              ]}
              defaultValue="active"
            />
            <p className="text-ink-2 m-0 text-xs">
              Arrow keys move the selection and skip disabled options.
            </p>
          </div>
        </div>
        <div className="border-line-soft grid gap-6 border-t pt-3 sm:grid-cols-3">
          <CheckboxGroup
            id="demo-matter-invalid"
            legend="Matter type"
            error="Pick at least one matter type."
          >
            <Checkbox label="Personal injury" />
            <Checkbox label="Family" />
            <Checkbox label="Immigration" />
          </CheckboxGroup>
          <RadioGroup
            id="demo-follow-up-invalid"
            legend="Follow-up"
            name="demo-follow-up-invalid"
            options={FOLLOW_UP_WINDOWS.slice(1, 4)}
            error="Choose a follow-up window."
          />
          <Segmented
            id="demo-status-invalid"
            label="Status"
            name="demo-status-invalid"
            options={STATUS_OPTIONS}
            error="Choose a status."
          />
        </div>
      </Section>

      <Section
        title="Pills"
        note="Status is neutral. Warm colours mean urgency only, and both are always written as text."
      >
        <Row label="Status">
          <StatusPill status="lead" />
          <StatusPill status="active" />
          <StatusPill status="closed" />
        </Row>
        <Row label="Follow-up">
          <UrgencyPill tone="overdue" text="Overdue · 3d" />
          <UrgencyPill tone="today" text="Today" />
          <UrgencyPill tone="later" text="Thu, Nov 19" />
          <UrgencyPill tone="none" text="Not set" />
          <UrgencyPill tone="muted" text="Mon, Oct 5" />
        </Row>
      </Section>

      <Section title="Chip" note="Active filters. Remove one to see it go.">
        <div className="flex flex-wrap gap-2">
          {chips.map((chip) => (
            <Chip
              key={chip.label}
              label={chip.label}
              value={chip.value}
              onRemove={() =>
                setChips((all) => all.filter((c) => c.label !== chip.label))
              }
            />
          ))}
          {chips.length === 0 && (
            <span className="text-13 text-ink-2">No filters.</span>
          )}
        </div>
      </Section>

      <Section
        title="Menu, tooltip and dialogs"
        note="Arrow keys move through the menu; Esc closes any overlay and returns focus to its trigger."
      >
        <Row label="Menu">
          <MoveMenu />
        </Row>
        <Row label="Viewer">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" disabledReason={VIEWER_REASON}>
                Move to…
                <ChevronDown aria-hidden className="size-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem>Active</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <span className="text-ink-2 text-xs">
            Same menu trigger, blocked: it never opens.
          </span>
        </Row>
        <Row label="Tooltip">
          <LazyTooltip content="Pipeline">
            <a
              href="#pipeline"
              aria-label="Pipeline"
              className="rounded-ctl text-ink-2 hover:bg-track hover:text-ink grid size-9 place-items-center transition-colors duration-150"
            >
              <Columns3 aria-hidden className="size-4" />
            </a>
          </LazyTooltip>
          <span className="text-ink-2 text-xs">Icon rail label on tablet.</span>
        </Row>
        <Row label="Dialog">
          <DiscardDialog />
        </Row>
        <Row label="Sheet">
          <SheetDemo />
          <span className="text-ink-2 text-xs">
            Mobile filters. Esc, the scrim or ✕ closes it.
          </span>
        </Row>
      </Section>

      <Section
        title="Date picker"
        note="Empty, set and invalid. Days before today are disabled; Clear removes the date."
      >
        <DateDemo />
        <Row label="Button trigger">
          <RescheduleDemo />
        </Row>
      </Section>

      <Section
        title="Toast"
        note="Bottom centre, 6s; hover or Alt+T pauses it. An error with Retry stays until acted on or dismissed."
      >
        <Row label="Success">
          <Button
            variant="ghost"
            onClick={() => toast.success('Contact saved')}
          >
            Contact saved
          </Button>
          <Button
            variant="ghost"
            onClick={() => toast.success('Marisol Ortega moved to Active.')}
          >
            Contact moved
          </Button>
        </Row>
        <Row label="Error">
          <Button
            variant="ghost"
            onClick={() =>
              toast.error("Move didn't save. Marisol Ortega is back in Lead.", {
                action: { label: 'Retry', onClick: () => {} },
              })
            }
          >
            Move failed
          </Button>
          <Button
            variant="ghost"
            onClick={() =>
              toast.error("You don't have permission to move contacts.")
            }
          >
            Forbidden
          </Button>
        </Row>
      </Section>

      <Section title="Loading, empty and error">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div aria-busy className="flex flex-col">
            {[
              ['w-2/5', 'w-2/3'],
              ['w-3/5', 'w-3/5'],
              ['w-1/3', 'w-3/4'],
              ['w-1/2', 'w-2/3'],
            ].map(([a, b]) => (
              <div
                key={a}
                className="border-line-soft flex flex-col gap-1.5 border-b py-2"
              >
                <Skeleton className={a} />
                <Skeleton className={b} />
              </div>
            ))}
          </div>
          <EmptyState
            icon={Users}
            title="No contacts yet."
            description="Add the first contact to start the pipeline."
            action={<Button variant="primary">New contact</Button>}
          />
          <EmptyState
            icon={Search}
            title="No contacts match these filters."
            description="Status: Closed · Follow-up: Overdue"
            action={<Button variant="ghost">Clear filters</Button>}
          />
          <ErrorState
            title="Contacts didn't load."
            description="The server didn't respond. Your filters are kept."
            onRetry={() => {}}
          />
        </div>
      </Section>
    </main>
  );
}
