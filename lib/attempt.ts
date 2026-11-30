import { fail, type Result } from '@/lib/contracts/result';
import { logger, type LogContext } from '@/lib/logger';

/**
 * A Server Action that never reached the server rejects; treat it as a failed write, not a crash.
 * `message` is what the screen tells the user; the cause is logged under `operation`.
 */
export async function attempt<T>(
  run: () => Promise<Result<T>>,
  operation: string,
  message: string,
  context?: LogContext,
): Promise<Result<T>> {
  try {
    return await run();
  } catch (e) {
    logger.error(operation, e, context);
    return fail('server', message);
  }
}
