import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';
import { FIRST_ID } from './_fixtures';

// We can only run this if the server will actually respond 503.
// Both Next's loaded .env and the playwright env count. If either has a key, skip.
function envFileHasKey(): boolean {
  try {
    const p = path.resolve(process.cwd(), '.env');
    if (!fs.existsSync(p)) return false;
    return /^OPENAI_API_KEY\s*=\s*\S+/m.test(fs.readFileSync(p, 'utf8'));
  } catch {
    return false;
  }
}

test('chat shows banner when OPENAI_API_KEY missing', async ({ page }) => {
  test.skip(!FIRST_ID, 'no MdB data');
  test.skip(!!process.env.OPENAI_API_KEY || envFileHasKey(), 'OPENAI_API_KEY set; cannot test 503 path');
  await page.goto(`/mdb/${FIRST_ID}?tab=chat`);
  const input = page.locator('textarea').first();
  if (await input.count()) {
    await input.fill('Test ohne API key');
    await page.keyboard.press('Meta+Enter').catch(() => {});
    await expect(page.getByText(/OPENAI_API_KEY/i)).toBeVisible({ timeout: 15_000 });
  }
});
