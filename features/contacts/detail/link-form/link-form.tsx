import type { Editor } from '@tiptap/react';

import { Button } from '@/components/ui/button';
import { ErrorText } from '@/components/form/error-text';
import { Input } from '@/components/form/input';

import { useLinkForm } from './use-link-form';

export function LinkForm({
  editor,
  current,
  onClose,
}: {
  editor: Editor;
  current: string;
  onClose(): void;
}) {
  const { value, error, errorId, field, apply, remove, change } = useLinkForm(
    editor,
    current,
    onClose,
  );

  return (
    <form onSubmit={apply} className="flex flex-wrap items-start gap-2">
      <div className="flex min-w-48 flex-1 flex-col gap-1">
        <Input
          ref={field}
          type="text"
          inputMode="url"
          aria-label="Link address"
          placeholder="example.com"
          value={value}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className="h-8"
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.stopPropagation();
              onClose();
            }
          }}
          onChange={(e) => change(e.target.value)}
        />
        {error && <ErrorText id={errorId}>{error}</ErrorText>}
      </div>
      <Button type="submit" variant="primary" size="sm">
        Apply
      </Button>
      {current && (
        <Button variant="ghost" size="sm" onClick={remove}>
          Remove link
        </Button>
      )}
      <Button variant="ghost" size="sm" onClick={onClose}>
        Cancel
      </Button>
    </form>
  );
}
