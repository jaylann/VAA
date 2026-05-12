import { test, expect } from '@playwright/test';

test('landing renders hero + three doors + nav', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText(/Was sagen sie\. Wie stimmen sie/i)).toBeVisible();
  await expect(page.getByRole('link', { name: /MdB-Profile/i }).first()).toBeVisible();
  await expect(
    page.getByRole('link', { name: /Diskussion starten|Diskussionsrunde/i }).first()
  ).toBeVisible();
});

test('header nav reaches /mdbs and /debate', async ({ page, viewport }) => {
  test.skip((viewport?.width ?? 0) < 768, 'header is hidden on mobile');
  await page.goto('/');
  await page.getByRole('link', { name: /^MdBs$/i }).first().click();
  await expect(page).toHaveURL(/\/mdbs/);
  await page.getByRole('link', { name: /Diskussion/i }).first().click();
  await expect(page).toHaveURL(/\/debate/);
});
