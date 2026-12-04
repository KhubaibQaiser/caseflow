import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/form/choice/checkbox';
import { CheckboxGroup } from '@/components/form/choice/checkbox-group';
import {
  Dialog,
  DialogClose,
  DialogTrigger,
} from '@/components/ui/dialog/dialog';
import { Sheet } from '@/components/ui/sheet';

export function SheetDemo() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost">Filters</Button>
      </DialogTrigger>
      <Sheet
        side="right"
        title="Filters"
        footer={
          <>
            <DialogClose asChild>
              <Button variant="ghost" className="h-10 flex-5">
                Cancel
              </Button>
            </DialogClose>
            <DialogClose asChild>
              <Button variant="primary" className="h-10 flex-7">
                Apply
              </Button>
            </DialogClose>
          </>
        }
      >
        <CheckboxGroup id="demo-sheet-status" legend="Status">
          <Checkbox label="Lead" count={642} />
          <Checkbox label="Active" count={642} />
          <Checkbox label="Closed" count={1153} />
        </CheckboxGroup>
      </Sheet>
    </Dialog>
  );
}
