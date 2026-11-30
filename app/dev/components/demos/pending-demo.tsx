import { useState } from 'react';

import { Button } from '@/components/ui/button';

export function PendingDemo() {
  const [pending, setPending] = useState(false);
  return (
    <Button
      variant="primary"
      pending={pending}
      pendingLabel="Saving…"
      onClick={() => {
        setPending(true);
        setTimeout(() => setPending(false), 1500);
      }}
    >
      Save contact
    </Button>
  );
}
