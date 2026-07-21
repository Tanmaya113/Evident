import { test, expect } from '@playwright/test';

test.describe('Home Page', () => {
  test('should render the landing page', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/Evident/);
    await expect(page.getByRole('heading', { name: 'Evident', level: 1 })).toBeVisible();
  });
});
