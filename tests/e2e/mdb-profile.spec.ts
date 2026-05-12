import { test, expect } from '@playwright/test';
import { FIRST_ID } from './_fixtures';

test('mdb profile renders hero + tabs', async ({ page }) => {
  test.skip(!FIRST_ID, 'no MdB data');
  await page.goto(`/mdb/${FIRST_ID}`);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('tablist')).toBeVisible({ timeout: 10_000 });
});
