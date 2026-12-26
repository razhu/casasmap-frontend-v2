import { test, expect } from '@playwright/test';

test.describe('Home Page', () => {
  test('should load and display property map', async ({ page }) => {
    await page.goto('/');

    // Wait for map to load
    await expect(page.locator('.mapboxgl-canvas')).toBeVisible();

    // Check property count is displayed
    await expect(page.locator('text=/\\d+ propiedades/')).toBeVisible();
  });

  test('should open filter pill and search', async ({ page }) => {
    await page.goto('/');

    // Click the "Tipo" filter pill
    await page.click('button:has-text("Tipo")');

    // Select "Venta"
    await page.click('button:has-text("Venta")');

    // Filter should be active
    await expect(page.locator('button:has-text("Venta")')).toHaveClass(/bg-primary/);
  });
});
