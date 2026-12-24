import { test, expect, type Page } from '@playwright/test';

/**
 * Full journey against the real API and database. The API runs without an AI
 * key, so verdicts come from its built-in demo claims.
 *
 * Run with E2E_API=true once the API is up on NEXT_PUBLIC_API_URL.
 */
test.skip(!process.env['E2E_API'], 'needs a running API (set E2E_API=true)');

// A check waits for Wikipedia, which can take a while when it limits requests
test.describe.configure({ timeout: 90_000 });

const password = 'correct-horse-battery';

async function register(page: Page): Promise<string> {
  const email = `e2e-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  await page.goto('/register');
  await page.getByLabel(/^Email/).fill(email);
  for (const field of await page.locator('input[type=password]').all()) await field.fill(password);
  await page.locator('button[type=submit]').click();
  await expect(page).toHaveURL(/\/dashboard/);
  return email;
}

const claims = (page: Page) => page.getByRole('list', { name: 'Claims' });

async function createSession(page: Page, type: string, title: string) {
  await page.goto('/sessions/new');
  await page.getByRole('button', { name: new RegExp(type) }).click();
  await page.getByLabel(/Title/).fill(title);
  await page.getByRole('button', { name: 'Create session' }).click();
  await expect(page.getByRole('heading', { name: title })).toBeVisible();
}

test('check a transcript, share the report, and sign back in', async ({ page, browser }) => {
  const email = await register(page);
  await createSession(page, 'Transcript', 'Myths');

  await page
    .getByLabel('Transcript text')
    .fill('Vaccines cause autism. The Great Wall of China is visible from space.');
  await page.getByRole('button', { name: 'Check claims' }).click();
  await expect(page.getByText('2 claims', { exact: true })).toBeVisible({ timeout: 30_000 });
  await expect(claims(page).getByText('False', { exact: true })).toBeVisible();

  // The report refreshes by itself once claims exist
  await page.getByRole('button', { name: 'Create link' }).click();
  const url = (await page.locator('code', { hasText: '/reports/' }).textContent())!.trim();
  const visitor = await (await browser.newContext()).newPage();
  await visitor.goto(url);
  await expect(visitor.getByRole('heading', { name: 'Myths' })).toBeVisible();
  await expect(visitor.getByText('Demo report.')).toBeVisible();

  // Revoking needs the login token; the link must really stop working
  page.on('dialog', (d) => void d.accept());
  await page.getByRole('button', { name: 'Stop sharing' }).click();
  await expect(page.getByRole('button', { name: 'Create link' })).toBeVisible();
  await visitor.reload();
  await expect(visitor.getByText('Report unavailable')).toBeVisible();

  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(page).toHaveURL(/\/sessions$/);
  await expect(page.getByText('Myths')).toHaveCount(0);

  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(page).toHaveURL(/\/login/);
  await page.goto('/dashboard');
  await expect(page).toHaveURL(/\/login/);

  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page).toHaveURL(/\/dashboard/);
});

test('check statements live', async ({ page }) => {
  await register(page);
  await createSession(page, 'Live', 'Debate');

  const input = page.getByLabel('Type a statement to check');
  await input.fill('The Sun revolves around the Earth.');
  await input.press('Enter');
  await expect(page.getByText('1 claim', { exact: true })).toBeVisible({ timeout: 30_000 });
  await expect(claims(page).getByText('False', { exact: true }).first()).toBeVisible();

  await input.fill('India is located in Europe.');
  await input.press('Enter');
  await expect(page.getByText('2 claims', { exact: true })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByLabel('What was said')).toHaveText(/Earth\.\s*India/);
});

test("another user cannot reach someone else's session", async ({ page }) => {
  await register(page);
  await createSession(page, 'Transcript', 'Private');
  const url = page.url();

  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(page).toHaveURL(/\/login/);
  await register(page);
  await page.goto(url);
  await expect(page.getByText('Session not found')).toBeVisible();
});

test('check text from the home page, then delete the account', async ({ page }) => {
  await register(page);
  await page.getByLabel('What do you want to check?').fill('Vaccines cause autism.');
  await page.getByRole('button', { name: 'Check claims' }).click();
  await expect(page.getByText('1 claim', { exact: true })).toBeVisible({ timeout: 30_000 });

  page.on('dialog', (d) => void d.accept());
  await page.goto('/privacy');
  await page.getByLabel('Your password').fill('not-my-password');
  await page.getByRole('button', { name: 'Delete my account' }).click();
  await expect(page.getByText('The current password is not correct')).toBeVisible();
  await page.getByLabel('Your password').fill(password);
  await page.getByRole('button', { name: 'Delete my account' }).click();
  await expect(page).toHaveURL(/:\d+\/$/);
});
