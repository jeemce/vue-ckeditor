import { test, expect } from '@playwright/test';

test.describe('widget v4 — browser', () => {
	test('loads CKEditor 4 and renders the editor UI', async ({ page }) => {
		await page.goto('/tests/browser/pages/v4.html');
		await page.waitForSelector('.cke', { timeout: 15_000 });
		await page.waitForSelector('.cke_editable', { timeout: 15_000 });
		// With the divarea plugin, the editable area is in the main DOM.
		await expect(page.locator('.cke_editable')).toBeVisible();
		// The toolbar should render some buttons.
		await expect(page.locator('.cke_button').first()).toBeVisible();
	});

	test('typing into the editor updates the v-model output', async ({ page }) => {
		await page.goto('/tests/browser/pages/v4.html');
		await page.waitForSelector('.cke_editable');
		await page.waitForTimeout(300);
		const editable = page.locator('.cke_editable');
		await editable.click();
		await page.waitForTimeout(200);
		// Clear the existing content, then type. We use `keyboard.type` with
		// a small per-keystroke delay so CKEditor 4 sees real key events and
		// fires its command pipeline (which our widget hooks into).
		await page.keyboard.press('ControlOrMeta+A');
		await page.keyboard.press('Delete');
		await page.keyboard.type('browser-test v4 content', { delay: 10 });
		// Give the post-command hook a moment to flush before blurring.
		await page.waitForTimeout(200);
		await page.locator('body').click({ position: { x: 0, y: 0 } });
		await page.waitForTimeout(200);
		const output = page.locator('#model-value');
		await expect(output).toContainText('browser-test v4 content');
	});

	test('respects modelValue prop as initial content', async ({ page }) => {
		await page.goto('/tests/browser/pages/v4.html');
		await page.waitForSelector('.cke_editable');
		await expect(page.locator('.cke_editable')).toContainText('Hello from v4!');
	});
});