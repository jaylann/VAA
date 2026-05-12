import { test, expect } from '@playwright/test';

test('debate setup page loads picker + topic input', async ({ page }) => {
  await page.goto('/debate');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('textbox').first()).toBeVisible({ timeout: 10_000 });
});
