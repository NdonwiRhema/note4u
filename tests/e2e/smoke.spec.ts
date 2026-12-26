import { expect, test } from '@playwright/test';

test.describe('Note You Deserve — public & auth entry flow', () => {
  test('landing page loads and clicking Write a note navigates to authentication', async ({
    page,
  }) => {
    await page.goto('/');

    await expect(page.getByRole('heading', { name: /Some things deserve to be said/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Write a note/i }).first()).toBeVisible();

    await page.getByRole('link', { name: /Write a note/i }).first().click();

    await expect(page).toHaveURL(/\/auth/);
    await expect(page.getByRole('button', { name: /Continue with Google/i })).toBeVisible();
  });
});
