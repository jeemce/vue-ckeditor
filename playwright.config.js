import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
	testDir: './tests/browser',
	testMatch: /.*\.spec\.js/,
	timeout: 45_000,
	expect: { timeout: 10_000 },
	fullyParallel: false,
	use: {
		baseURL: 'http://localhost:5173',
		trace: 'retain-on-failure',
		screenshot: 'only-on-failure',
	},
	webServer: {
		command: 'npx vite serve --config vite.browser.config.js --port 5173 --host 127.0.0.1 --strictPort',
		url: 'http://localhost:5173/tests/browser/pages/v4.html',
		reuseExistingServer: !process.env.CI,
		timeout: 90_000,
		stdout: 'pipe',
		stderr: 'pipe',
	},
	projects: [
		{ name: 'chromium', use: { ...devices['Desktop Chrome'] } },
	],
});