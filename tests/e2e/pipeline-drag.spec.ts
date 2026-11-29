import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Page, Request } from '@playwright/test';

import { inDays, newContact, searchToken } from './data';
import { settleAnimations, storage } from './helpers';

// Drag and drop on the pipeline (ADR-0014). Runs as the seeded Admin; each test makes its own contacts and
// filters the board to them with ?q=, so columns hold only this test's cards and the counts are exact.

type Col = 'Lead' | 'Active' | 'Closed';

const main = (page: Page) => page.getByRole('main');
const column = (page: Page, status: Col) =>
  main(page).getByRole('region', { name: new RegExp(`^${status}`) });
// In main: the dragged copy is the same card again, in body, until its drop animation ends.
const card = (page: Page, id: string) =>
  main(page).locator(`[data-card="${id}"]`);
const inColumn = (page: Page, status: Col, id: string) =>
  column(page, status).locator(`[data-card="${id}"]`);
const count = async (page: Page, status: Col) =>
  Number(
    (await column(page, status).getByRole('heading').innerText()).replace(
      /\D/g,
      '',
    ),
  );
const copy = (page: Page) => page.locator('[data-drag-copy]');

const token = () => searchToken('Drg');

// Taps before hydration do nothing (dragging is client code), so wait for the page to settle.
async function board(page: Page, q: string) {
  await page.goto(`/pipeline?q=${q}`);
  await page.waitForLoadState('networkidle');
}

/** Every Server Action this page sends; a drop that changes nothing sends none. */
function actions(page: Page) {
  const sent: Request[] = [];
  page.on('request', (r) => {
    if (r.method() === 'POST' && r.headers()['next-action']) sent.push(r);
  });
  return sent;
}

/** Holds the next Server Action for `ms`, so whatever follows overlaps a move that hasn't settled. */
async function holdNextAction(page: Page, ms: number) {
  let held = false;
  await page.route('**/pipeline**', async (route) => {
    const req = route.request();
    if (!held && req.method() === 'POST' && req.headers()['next-action']) {
      held = true;
      await new Promise((done) => setTimeout(done, ms));
    }
    await route.continue();
  });
}

/** Presses on the card, moves past the 5px threshold, then to the middle of `to`, and holds there. */
async function pickUp(
  page: Page,
  id: string,
  to: Col | { x: number; y: number },
) {
  const from = await card(page, id).boundingBox();
  if (!from) throw new Error(`card ${id} is not on screen`);
  const end =
    typeof to === 'string' ? await column(page, to).boundingBox() : null;
  const point =
    typeof to === 'string'
      ? { x: end!.x + end!.width / 2, y: end!.y + 80 }
      : to;
  await page.mouse.move(from.x + 20, from.y + 10);
  await page.mouse.down();
  await page.mouse.move(from.x + 30, from.y + 20, { steps: 4 });
  await page.mouse.move(point.x, point.y, { steps: 12 });
}

type Box = { x: number; y: number; width: number; height: number };

/**
 * Records where the dragged copy is, now and on every frame from now on, until it is gone. Read it with
 * `copyPath`. The first entry is where the copy was when tracking began, so start it just before the drop.
 */
async function trackCopy(page: Page) {
  await page.evaluate(() => {
    const path: Box[] = [];
    Object.assign(window, { copyPath: path });
    const sample = () => {
      const el = document.querySelector('[data-drag-copy]');
      // Only while it is drawn. dnd-kit hides its overlay once the drag is over, a moment before React removes
      // the copy, and a hidden element has no boxes: it would read as 0 by 0 at the corner.
      if (el && el.getClientRects().length > 0) {
        const { x, y, width, height } = el.getBoundingClientRect();
        path.push({ x, y, width, height });
      }
    };
    const frame = () => {
      sample();
      requestAnimationFrame(frame);
    };
    sample();
    requestAnimationFrame(frame);
  });
}
const copyPath = (page: Page) =>
  page.evaluate(() => (window as unknown as { copyPath: Box[] }).copyPath);

async function dragCard(page: Page, id: string, to: Col) {
  await pickUp(page, id, to);
  await page.mouse.up();
}

test('a mouse drag moves the card to Active, updates the counts, toasts and persists', async ({
  page,
}) => {
  const q = token();
  const c = await newContact({ name: `${q} Mouse`, followUpOn: inDays(-3) });
  await board(page, q);
  expect(await count(page, 'Lead')).toBe(1);
  expect(await count(page, 'Active')).toBe(0);

  await dragCard(page, c.id, 'Active');

  await expect(page.getByText(`${c.fullName} moved to Active.`)).toBeVisible();
  await expect(inColumn(page, 'Active', c.id)).toHaveCount(1);
  await expect(inColumn(page, 'Lead', c.id)).toHaveCount(0);
  expect(await count(page, 'Lead')).toBe(0);
  expect(await count(page, 'Active')).toBe(1);

  await page.reload();
  await page.waitForLoadState('networkidle');
  await expect(inColumn(page, 'Active', c.id)).toHaveCount(1);
});

test('after a drop on another column the copy goes away where it is, never to the corner', async ({
  page,
}) => {
  const q = token();
  const c = await newContact({ name: `${q} Land` });
  await board(page, q);
  const grid = await main(page).boundingBox();
  const source = await card(page, c.id).boundingBox();

  await pickUp(page, c.id, 'Active');
  await expect(copy(page)).toBeVisible();
  await trackCopy(page);
  await page.mouse.up();
  await expect(inColumn(page, 'Active', c.id)).toHaveCount(1);
  await expect(copy(page)).toHaveCount(0);

  // The source card has left Lead, so there is nothing to fly back to. The copy stays where it was dropped
  // until it is gone: it never heads for the window's top-left corner, and never shrinks.
  // After a move the copy is hidden within a frame, so the path may hold little more than where it was dropped.
  const path = await copyPath(page);
  expect(path.length).toBeGreaterThan(0);
  const dropped = path[0]!;
  for (const at of path) {
    expect(at.x).toBeGreaterThanOrEqual(grid!.x);
    expect(at.y).toBeGreaterThanOrEqual(grid!.y);
    expect(Math.abs(at.x - dropped.x)).toBeLessThan(4);
    expect(Math.abs(at.y - dropped.y)).toBeLessThan(4);
    expect(at.width).toBeGreaterThan(source!.width - 2);
  }
});

test('a drop back on its own column flies the copy home to its card', async ({
  page,
}) => {
  const q = token();
  const c = await newContact({ name: `${q} Home` });
  await board(page, q);
  const source = await card(page, c.id).boundingBox();

  await pickUp(page, c.id, 'Active');
  const lead = await column(page, 'Lead').boundingBox();
  await page.mouse.move(lead!.x + lead!.width / 2, lead!.y + 240, {
    steps: 8,
  });
  const grid = await main(page).boundingBox();
  await trackCopy(page);
  await page.mouse.up();
  await expect(copy(page)).toHaveCount(0);

  // It travels for several frames and ends on its card, at full width, and is never drawn off the board.
  const path = await copyPath(page);
  expect(path.length).toBeGreaterThan(3);
  const first = path[0]!;
  const last = path[path.length - 1]!;
  expect(Math.abs(first.y - source!.y)).toBeGreaterThan(40);
  expect(Math.abs(last.x - source!.x)).toBeLessThan(4);
  expect(Math.abs(last.y - source!.y)).toBeLessThan(4);
  for (const at of path) {
    expect(at.x).toBeGreaterThanOrEqual(grid!.x);
    expect(at.y).toBeGreaterThanOrEqual(grid!.y);
    expect(at.width).toBeGreaterThan(source!.width - 2);
  }
  await expect(inColumn(page, 'Lead', c.id)).toHaveCount(1);
});

test('a click still opens the contact and the Move menu still opens', async ({
  page,
}) => {
  const q = token();
  const c = await newContact({ name: `${q} Click` });
  await board(page, q);
  const it = card(page, c.id);

  await it.getByRole('button', { name: /Move to/ }).click();
  await expect(page.getByRole('menu')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu')).toHaveCount(0);

  await it.getByRole('link', { name: c.fullName }).click();
  await expect(page).toHaveURL(new RegExp(`/contacts/${c.id}$`));
});

test('dropping on its own column or outside the board does nothing', async ({
  page,
}) => {
  const q = token();
  const c = await newContact({ name: `${q} Stay` });
  const sent = actions(page);
  await board(page, q);

  // Over its own column nothing is marked; over another column, that column is.
  await pickUp(page, c.id, 'Lead');
  await expect(card(page, c.id)).toHaveAttribute('data-dragging');
  await expect(column(page, 'Lead')).not.toHaveAttribute('data-drop-target');
  const active = await column(page, 'Active').boundingBox();
  await page.mouse.move(active!.x + active!.width / 2, active!.y + 80, {
    steps: 8,
  });
  await expect(column(page, 'Active')).toHaveAttribute('data-drop-target');
  const lead = await column(page, 'Lead').boundingBox();
  await page.mouse.move(lead!.x + lead!.width / 2, lead!.y + 80, { steps: 8 });
  await page.mouse.up();
  await expect(card(page, c.id)).not.toHaveAttribute('data-dragging');

  // Above the board, on the page heading.
  const heading = await page
    .getByRole('heading', { level: 1, name: 'Pipeline' })
    .boundingBox();
  await pickUp(page, c.id, { x: heading!.x + 10, y: heading!.y + 5 });
  await page.mouse.up();

  await expect(inColumn(page, 'Lead', c.id)).toHaveCount(1);
  expect(await count(page, 'Lead')).toBe(1);
  await expect(page.getByText(/moved to/)).toHaveCount(0);
  await expect(page).toHaveURL(/\/pipeline\?q=/);
  expect(sent).toHaveLength(0);
});

test('two quick drags end in the second column after a reload', async ({
  page,
}) => {
  const q = token();
  const c = await newContact({ name: `${q} Twice` });
  await board(page, q);
  // The first move is still on the wire when the second drag starts.
  await holdNextAction(page, 1500);

  await dragCard(page, c.id, 'Active');
  await expect(inColumn(page, 'Active', c.id)).toHaveCount(1);
  // dnd-kit takes no new drag until the last drop's 150ms animation has ended; nobody presses again that fast.
  await expect(copy(page)).toHaveCount(0);
  await dragCard(page, c.id, 'Closed');
  await expect(inColumn(page, 'Closed', c.id)).toHaveCount(1);
  await expect(page.getByText(`${c.fullName} moved to Closed.`)).toBeVisible();

  await page.reload();
  await page.waitForLoadState('networkidle');
  await expect(inColumn(page, 'Closed', c.id)).toHaveCount(1);
  expect(await count(page, 'Lead')).toBe(0);
  expect(await count(page, 'Active')).toBe(0);
  expect(await count(page, 'Closed')).toBe(1);
});

test('a drag right after a menu move ends in the dragged column', async ({
  page,
}) => {
  const q = token();
  const c = await newContact({ name: `${q} Menu` });
  await board(page, q);
  await holdNextAction(page, 1500);

  await card(page, c.id)
    .getByRole('button', { name: /Move to/ })
    .click();
  await page.getByRole('menuitem', { name: 'Active' }).click();
  await expect(inColumn(page, 'Active', c.id)).toHaveCount(1);
  // The open menu holds the pointer until it has closed.
  await expect(page.getByRole('menu')).toHaveCount(0);
  await dragCard(page, c.id, 'Closed');
  await expect(inColumn(page, 'Closed', c.id)).toHaveCount(1);
  await expect(page.getByText(`${c.fullName} moved to Closed.`)).toBeVisible();

  await page.reload();
  await page.waitForLoadState('networkidle');
  await expect(inColumn(page, 'Closed', c.id)).toHaveCount(1);
  expect(await count(page, 'Lead')).toBe(0);
  expect(await count(page, 'Active')).toBe(0);
  expect(await count(page, 'Closed')).toBe(1);
});

test('a 120-character name stays inside the dragged copy', async ({ page }) => {
  const q = token();
  const c = await newContact({ name: q + 'w'.repeat(120 - q.length) });
  await board(page, q);
  const source = await card(page, c.id).boundingBox();

  await pickUp(page, c.id, 'Active');
  await expect(copy(page)).toBeVisible();
  const lifted = await copy(page).boundingBox();
  expect(lifted!.width).toBeLessThanOrEqual(source!.width + 1);
  // The name is cut short inside the copy, not spilling past its edge.
  const link = copy(page).locator('[data-card-link]');
  const name = await link.boundingBox();
  expect(name!.x + name!.width).toBeLessThanOrEqual(lifted!.x + lifted!.width);
  expect(await link.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(
    true,
  );
  await page.mouse.up();
});

test.describe('on a 1024px touch tablet', () => {
  test.use({ viewport: { width: 1024, height: 768 }, hasTouch: true });

  /** Real touch input through the DevTools protocol, so Chromium fires touch pointer events and scrolls natively. */
  async function touch(page: Page) {
    const cdp = await page.context().newCDPSession(page);
    const send = (
      type: 'touchStart' | 'touchMove' | 'touchEnd',
      x?: number,
      y?: number,
    ) =>
      cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: x === undefined ? [] : [{ x, y: y! }],
      });
    return {
      start: (x: number, y: number) => send('touchStart', x, y),
      move: (x: number, y: number) => send('touchMove', x, y),
      end: () => send('touchEnd'),
    };
  }

  test('a touch hold drags on a 1024px tablet, and a quick swipe scrolls instead', async ({
    page,
  }) => {
    const q = token();
    const c = await newContact({ name: `${q} Touch` });
    await board(page, q);
    const finger = await touch(page);
    const from = await card(page, c.id).boundingBox();
    const to = await column(page, 'Active').boundingBox();

    // A hold past 250ms picks the card up.
    await finger.start(from!.x + 20, from!.y + 10);
    await page.waitForTimeout(300);
    const steps = 10;
    for (let i = 1; i <= steps; i++)
      await finger.move(
        from!.x + 20 + ((to!.x + to!.width / 2 - from!.x - 20) * i) / steps,
        from!.y + 10 + ((to!.y + 80 - from!.y - 10) * i) / steps,
      );
    await finger.end();
    await expect(inColumn(page, 'Active', c.id)).toHaveCount(1);
    await expect(
      page.getByText(`${c.fullName} moved to Active.`),
    ).toBeVisible();

    // A swipe that moves at once scrolls the full Lead column and moves nothing.
    const sent = actions(page);
    await page.goto('/pipeline');
    await page.waitForLoadState('networkidle');
    const scroller = column(page, 'Lead').locator('[data-scroller]');
    const box = await scroller.boundingBox();
    const x = box!.x + box!.width / 2;
    await finger.start(x, box!.y + box!.height - 40);
    for (let i = 1; i <= 8; i++)
      await finger.move(x, box!.y + box!.height - 40 - i * 40);
    await finger.end();
    await expect
      .poll(() => scroller.evaluate((el) => el.scrollTop))
      .toBeGreaterThan(0);
    await expect(page.locator('[data-dragging]')).toHaveCount(0);
    expect(sent).toHaveLength(0);
  });
});

test('after resizing below 768px, cards don’t drag, and widening brings it back', async ({
  page,
}) => {
  const q = token();
  const c = await newContact({ name: `${q} Narrow` });
  const sent = actions(page);
  await board(page, q);
  await page.setViewportSize({ width: 700, height: 900 });

  const from = await card(page, c.id).boundingBox();
  await page.mouse.move(from!.x + 20, from!.y + 10);
  await page.mouse.down();
  await page.mouse.move(from!.x + 200, from!.y + 200, { steps: 12 });
  await expect(page.locator('[data-dragging]')).toHaveCount(0);
  await expect(copy(page)).toHaveCount(0);
  await page.mouse.up();
  await expect(inColumn(page, 'Lead', c.id)).toHaveCount(1);
  expect(sent).toHaveLength(0);

  // The card is a plain list item again, with no Drag button, and its Move menu still works.
  await expect(column(page, 'Lead').getByRole('listitem')).toHaveCount(1);
  await expect(page.getByRole('button', { name: /^Drag / })).toHaveCount(0);
  await card(page, c.id)
    .getByRole('button', { name: /Move to/ })
    .click();
  await expect(page.getByRole('menu')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu')).toHaveCount(0);

  // Wide again: dragging is back. Once dnd-kit has marked the Drag button, the card itself carries none of it.
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(
    page.getByRole('button', { name: `Drag ${c.fullName}` }),
  ).toHaveAttribute('aria-describedby');
  await expect(column(page, 'Lead').getByRole('listitem')).toHaveCount(1);
  for (const attr of ['role', 'tabindex', 'aria-disabled'])
    await expect(card(page, c.id)).not.toHaveAttribute(attr);
  await dragCard(page, c.id, 'Active');
  await expect(inColumn(page, 'Active', c.id)).toHaveCount(1);
});

test.describe('as a viewer', () => {
  test.use({ storageState: storage.viewer });

  test('as a viewer, dragging a card does nothing', async ({ page }) => {
    const q = token();
    const c = await newContact({ name: `${q} Viewer` });
    const sent = actions(page);
    await board(page, q);

    await pickUp(page, c.id, 'Active');
    await expect(page.locator('[data-dragging]')).toHaveCount(0);
    await expect(column(page, 'Active')).not.toHaveAttribute(
      'data-drop-target',
    );
    await page.mouse.up();
    await expect(inColumn(page, 'Lead', c.id)).toHaveCount(1);
    expect(sent).toHaveLength(0);
  });
});

test('@mobile holding and moving a card doesn’t move it', async ({ page }) => {
  const q = token();
  const c = await newContact({ name: `${q} Phone` });
  const sent = actions(page);
  await board(page, q);
  const cdp = await page.context().newCDPSession(page);
  const from = await card(page, c.id).boundingBox();
  const x = from!.x + 20;
  const y = from!.y + 10;

  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x, y }],
  });
  await page.waitForTimeout(300);
  for (let i = 1; i <= 8; i++)
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: x + i * 20, y }],
    });
  await expect(page.locator('[data-dragging]')).toHaveCount(0);
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchEnd',
    touchPoints: [],
  });
  await expect(inColumn(page, 'Lead', c.id)).toHaveCount(1);
  expect(sent).toHaveLength(0);
});

// Keyboard drag (T18d): the Drag button after Move to… picks the card up with Space; Left and Right choose a column.

const axe = async (page: Page) => {
  await settleAnimations(page);
  return new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
};

/**
 * Waits out the end of a drop. After a keyboard drop dnd-kit moves focus itself, one frame after its 150ms drop
 * animation. A focus check made before that would pass even when focus then hops somewhere else.
 */
async function dropSettled(page: Page) {
  await expect(copy(page)).toHaveCount(0);
  await page.waitForTimeout(400);
}

/** Tabs from the card's Move to… onto its Drag button, so the focus is a keyboard focus. */
async function focusDrag(page: Page, id: string, name: string) {
  await card(page, id)
    .getByRole('button', { name: /Move to/ })
    .focus();
  await page.keyboard.press('Tab');
  const drag = page.getByRole('button', { name: `Drag ${name}` });
  await expect(drag).toBeFocused();
  return drag;
}

const said = (page: Page, text: string) =>
  expect(page.getByText(text, { exact: true })).toBeAttached();

test('Space, ArrowRight, Space moves a card to Active by keyboard', async ({
  page,
}) => {
  const q = token();
  const c = await newContact({ name: `${q} Keys` });
  await board(page, q);
  await focusDrag(page, c.id, c.fullName);

  await page.keyboard.press('Space');
  await said(page, `Picked up ${c.fullName} from Lead.`);
  await page.keyboard.press('ArrowRight');
  await said(page, `${c.fullName} is over Active.`);
  await expect(column(page, 'Active')).toHaveAttribute('data-drop-target');
  await page.keyboard.press('Space');

  await expect(inColumn(page, 'Active', c.id)).toHaveCount(1);
  await expect(page.getByText(`${c.fullName} moved to Active.`)).toBeVisible();
  // It was Lead's only card, so the keyboard lands on Lead's heading, and stays there.
  await dropSettled(page);
  await expect(page.locator('[data-column="lead"]')).toBeFocused();
});

test('after a keyboard drop, focus goes to the next card in the column and stays', async ({
  page,
}) => {
  const q = token();
  // The more overdue lead sorts first.
  const first = await newContact({
    name: `${q} First`,
    followUpOn: inDays(-9),
  });
  const next = await newContact({ name: `${q} Next`, followUpOn: inDays(-3) });
  await board(page, q);
  await focusDrag(page, first.id, first.fullName);

  await page.keyboard.press('Space');
  await page.keyboard.press('ArrowRight');
  await said(page, `${first.fullName} is over Active.`);
  await page.keyboard.press('Space');

  await expect(inColumn(page, 'Active', first.id)).toHaveCount(1);
  await dropSettled(page);
  await expect(card(page, next.id).locator('[data-card-link]')).toBeFocused();
});

test('ArrowRight twice reaches Closed, and ArrowDown does nothing', async ({
  page,
}) => {
  const q = token();
  const c = await newContact({ name: `${q} Far` });
  await board(page, q);
  await focusDrag(page, c.id, c.fullName);

  await page.keyboard.press('Space');
  await said(page, `Picked up ${c.fullName} from Lead.`);
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('[data-drop-target]')).toHaveCount(0);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await said(page, `${c.fullName} is over Closed.`);
  await page.keyboard.press('Space');
  await expect(inColumn(page, 'Closed', c.id)).toHaveCount(1);
});

test('Escape and Tab cancel a keyboard drag', async ({ page }) => {
  const q = token();
  const c = await newContact({ name: `${q} Cancel` });
  const sent = actions(page);
  await board(page, q);

  for (const key of ['Escape', 'Tab']) {
    await focusDrag(page, c.id, c.fullName);
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowRight');
    await said(page, `${c.fullName} is over Active.`);
    await page.keyboard.press(key);
    await said(page, `${c.fullName} was not moved.`);
    await expect(page.locator('[data-dragging]')).toHaveCount(0);
    await expect(inColumn(page, 'Lead', c.id)).toHaveCount(1);
    // The keyboard stays where it was, on the Drag button.
    await expect(
      page.getByRole('button', { name: `Drag ${c.fullName}` }),
    ).toBeFocused();
  }
  expect(sent).toHaveLength(0);
});

test('the Drag button shows only on focus, and Viewers have none', async ({
  page,
  browser,
}) => {
  const q = token();
  const c = await newContact({ name: `${q} Shown` });
  await board(page, q);
  const drag = page.getByRole('button', { name: `Drag ${c.fullName}` });
  await expect(drag).toBeAttached();
  await expect(drag).toHaveCSS('opacity', '0');
  await focusDrag(page, c.id, c.fullName);
  await expect(drag).toHaveCSS('opacity', '1');

  const viewer = await browser.newPage({ storageState: storage.viewer });
  await board(viewer, q);
  await expect(card(viewer, c.id)).toBeVisible();
  await expect(viewer.getByRole('button', { name: /^Drag / })).toHaveCount(0);
  await viewer.close();
});

test('@mobile phones have no Drag button', async ({ page }) => {
  const q = token();
  const c = await newContact({ name: `${q} Pocket` });
  await board(page, q);
  await expect(card(page, c.id)).toBeVisible();
  await expect(page.getByRole('button', { name: /^Drag / })).toHaveCount(0);
});

test('axe passes while a card is picked up', async ({ page }) => {
  const q = token();
  const c = await newContact({ name: `${q} Axe` });
  await board(page, q);
  await focusDrag(page, c.id, c.fullName);
  await page.keyboard.press('Space');
  await said(page, `Picked up ${c.fullName} from Lead.`);
  expect((await axe(page)).violations).toEqual([]);
  await page.keyboard.press('Escape');
});
