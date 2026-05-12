import { test, expect } from '@playwright/test';
import { FIRST_ID } from './_fixtures';

test('chat streams a response with key', async ({ page }) => {
  test.skip(!process.env.OPENAI_API_KEY, 'OPENAI_API_KEY required');
  test.skip(!FIRST_ID, 'no MdB data');
  await page.goto(`/mdb/${FIRST_ID}?tab=chat`);
  const input = page.locator('textarea').first();
  await input.fill('Wie haben Sie zum Bürgergeld abgestimmt?');
  await page.keyboard.press('Meta+Enter');
  await expect(
    page.locator('text=/\\[S\\d|\\[V\\d|Bürgergeld|Abstimmung/i').first()
  ).toBeVisible({ timeout: 30_000 });
});
