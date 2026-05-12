import { test, expect } from '@playwright/test';

test('mdbs page renders cards', async ({ page }) => {
  await page.goto('/mdbs');
  const cards = page.locator('a[href^="/mdb/"]');
  await expect(cards.first()).toBeVisible({ timeout: 10_000 });
});
