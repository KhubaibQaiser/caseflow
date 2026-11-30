import { digestOf } from '@/lib/digest-of';

// Chrome, Firefox and Safari wordings of a fetch that never reached the server.
const NETWORK = /failed to fetch|networkerror|load failed/i;

export type ReasonClass = 'network' | 'server' | 'unexpected';

export function reasonClass(error: unknown, offline: boolean): ReasonClass {
  if (
    offline ||
    (error instanceof Error &&
      (error.name === 'ChunkLoadError' || NETWORK.test(error.message)))
  )
    return 'network';
  return digestOf(error) ? 'server' : 'unexpected';
}
