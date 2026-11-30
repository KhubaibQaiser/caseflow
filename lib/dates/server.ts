import 'server-only';
import { cookies } from 'next/headers';
import { TZ_COOKIE } from '@/lib/cookie';
import { resolveTimeZone } from './date-only';

export async function getRequestTimeZone(): Promise<string> {
  return resolveTimeZone((await cookies()).get(TZ_COOKIE)?.value);
}
