import { test } from '@playwright/test';
import fs from 'fs';
import { FIRST_ID } from './_fixtures';

test('screenshot landing', async ({ page }, info) => {
  fs.mkdirSync('test-results/screens', { recursive: true });
  await page.goto('/');
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.screenshot({
    path: `test-results/screens/landing-${info.project.name}.png`,
    fullPage: true,
  });
});

test('screenshot mdb profile', async ({ page }, info) => {
  test.skip(!FIRST_ID, 'no data');
  fs.mkdirSync('test-results/screens', { recursive: true });
  await page.goto(`/mdb/${FIRST_ID}`);
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.screenshot({
    path: `test-results/screens/mdb-${info.project.name}.png`,
    fullPage: true,
  });
});

test('screenshot debate', async ({ page }, info) => {
  fs.mkdirSync('test-results/screens', { recursive: true });
  await page.goto('/debate');
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.screenshot({
    path: `test-results/screens/debate-${info.project.name}.png`,
    fullPage: true,
  });
});

test('screenshot mdbs list', async ({ page }, info) => {
  fs.mkdirSync('test-results/screens', { recursive: true });
  await page.goto('/mdbs');
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.screenshot({
    path: `test-results/screens/mdbs-${info.project.name}.png`,
    fullPage: true,
  });
});
