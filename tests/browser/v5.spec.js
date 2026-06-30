import { test, expect } from '@playwright/test';

test.describe('widget v5 — browser', () => {
	test('mounts the CKEditor 5 toolbar inside the host div', async ({ page }) => {
		await page.goto('/tests/browser/pages/v5.html');
		await page.waitForSelector('.ck.ck-editor', { timeout: 20_000 });
		await expect(page.locator('.ck.ck-toolbar')).toBeVisible();
		await expect(page.locator('.ck-content')).toBeVisible();
	});

	test('typing updates the v-model output', async ({ page }) => {
		await page.goto('/tests/browser/pages/v5.html');
		await page.waitForSelector('.ck.ck-editor');
		// Give CKEditor 5 a moment to fully wire up the editable area.
		await page.waitForTimeout(500);
		await page.locator('.ck-content').click();
		// Clear then type — `insertText` is faster and avoids a per-keystroke
		// hang we observed with `keyboard.type` against heavy plugin sets.
		await page.keyboard.press('ControlOrMeta+A');
		await page.keyboard.press('Delete');
		await page.keyboard.insertText('browser-test v5 content');
		await expect(page.locator('#model-value')).toContainText('browser-test v5 content');
	});

	test('respects modelValue prop as initial content', async ({ page }) => {
		await page.goto('/tests/browser/pages/v5.html');
		await page.waitForSelector('.ck-content');
		await expect(page.locator('.ck-content')).toContainText('Hello from v5!');
	});

	test('editor destroys cleanly when the component unmounts', async ({ page }) => {
		await page.goto('/tests/browser/pages/v5.html');
		await page.waitForSelector('.ck.ck-editor');
		await page.evaluate(async () => {
			const root = document.getElementById('app');
			const app = root.__vue_app__;
			if (app) {
				app.unmount();
				// editor.destroy() is async; give it a moment to finish.
				await new Promise((r) => setTimeout(r, 500));
			}
		});
		await expect(page.locator('.ck.ck-editor')).toHaveCount(0);
	});
});