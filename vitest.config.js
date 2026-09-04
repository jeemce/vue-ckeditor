import { defineConfig } from 'vitest/config';
import vue from '@vitejs/plugin-vue';
import { fileURLToPath } from 'node:url';

export default defineConfig({
	plugins: [vue()],
	resolve: {
		alias: {
			'@widgets': fileURLToPath(new URL('./widgets', import.meta.url)),
			'@plugins': fileURLToPath(new URL('./plugins', import.meta.url)),
			'ckeditor5': fileURLToPath(new URL('./tests/ckeditor5-mock.js', import.meta.url)),
		},
	},
	test: {
		environment: 'happy-dom',
		globals: true,
		include: ['tests/**/*.test.js'],
		setupFiles: ['./tests/setup.js'],
	},
});