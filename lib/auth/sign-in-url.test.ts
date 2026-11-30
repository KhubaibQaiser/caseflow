import { expect, it } from 'vitest';

import { expiredSignInUrl } from './sign-in-url';

it('asks to sign in again, with no way back by default', () => {
  expect(expiredSignInUrl()).toBe('/login?reason=expired');
  expect(expiredSignInUrl('')).toBe('/login?reason=expired');
});

it('encodes the path to return to', () => {
  expect(expiredSignInUrl('/contacts/c1/edit')).toBe(
    '/login?reason=expired&next=%2Fcontacts%2Fc1%2Fedit',
  );
  expect(expiredSignInUrl('/contacts?q=a&b')).toBe(
    '/login?reason=expired&next=%2Fcontacts%3Fq%3Da%26b',
  );
});
