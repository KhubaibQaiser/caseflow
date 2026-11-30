import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

export type Role = 'admin' | 'viewer';

const ACCOUNT: Record<Role, { email: string; passwordEnv: string }> = {
  admin: { email: 'admin@caseflow.test', passwordEnv: 'SEED_ADMIN_PASSWORD' },
  viewer: {
    email: 'viewer@caseflow.test',
    passwordEnv: 'SEED_VIEWER_PASSWORD',
  },
};

// Saved by global-setup. The default project runs as Admin; a spec opts in with
// `test.use({ storageState: storage.viewer })` or `storage.signedOut`.
export const storage = {
  admin: 'tests/e2e/.auth/admin.json',
  viewer: 'tests/e2e/.auth/viewer.json',
  signedOut: { cookies: [], origins: [] },
};

export function seedPassword(role: Role): string {
  const v = process.env[ACCOUNT[role].passwordEnv];
  if (!v) throw new Error(`e2e needs ${ACCOUNT[role].passwordEnv} (seeded)`);
  return v;
}

export async function signIn(page: Page, email: string, password: string) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
}

// A fresh session through the real form; the page must be signed out first.
export async function signInAs(page: Page, role: Role) {
  await signIn(page, ACCOUNT[role].email, seedPassword(role));
  await page.waitForURL((u) => u.pathname !== '/login');
}

// Waits for finite animations (menu, popover and sheet enters) to end, so axe never reads blended mid-fade colours.
// Looping ones (spinners, the loading bar) are skipped; the wait is bounded.
// Also waits for a non-empty document.title: streamed metadata lands after the body, and axe's document-title rule reads it.
export async function settleAnimations(page: Page) {
  await page.waitForFunction(() => document.title.trim() !== '', undefined, {
    timeout: 5_000,
  });
  await page.waitForFunction(
    () =>
      document
        .getAnimations()
        .every(
          (a) =>
            a.playState !== 'running' ||
            a.effect?.getComputedTiming().iterations === Infinity,
        ),
    undefined,
    { timeout: 5_000 },
  );
}

/** Opens the theme menu once its lazy code has loaded (before that the button is a stand-in). */
export async function openThemeMenu(page: Page) {
  const button = page.getByRole('button', { name: /^Theme/ });
  await expect(button).toHaveAttribute('aria-haspopup', 'menu');
  await button.click();
}

// The WCAG tags every axe run in the suite checks.
export const axeTags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

// Runs axe once animations have settled; `within` limits it to one subtree.
export async function axe(page: Page, within?: string) {
  await settleAnimations(page);
  const builder = new AxeBuilder({ page });
  if (within) builder.include(within);
  return builder.withTags(axeTags).analyze();
}

export const main = (page: Page) => page.getByRole('main');
export const column = (page: Page, status: string) =>
  main(page).getByRole('region', { name: new RegExp(`^${status}`) });
export const count = async (page: Page, status: string) =>
  Number(
    (await column(page, status).getByRole('heading').innerText()).replace(
      /\D/g,
      '',
    ),
  );
