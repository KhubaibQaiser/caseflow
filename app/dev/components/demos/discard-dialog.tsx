import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogTrigger,
} from '@/components/ui/dialog/dialog';
import { DialogContent } from '@/components/ui/dialog/dialog-content';

export function DiscardDialog() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost">Cancel edit</Button>
      </DialogTrigger>
      <DialogContent
        title="Discard changes?"
        description="Your edits to Marisol Ortega haven't been saved."
        footer={
          <>
            <DialogClose asChild>
              <Button variant="ghost">Keep editing</Button>
            </DialogClose>
            <DialogClose asChild>
              <Button variant="primary">Discard</Button>
            </DialogClose>
          </>
        }
      />
    </Dialog>
  );
}
