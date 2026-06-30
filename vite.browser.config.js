import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { fileURLToPath, URL } from 'node:url';

// Dedicated Vite config for browser test pages. Aliases `vue` to the runtime +
// compiler build so test harnesses can use inline templates and SFCs share a
// single Vue instance.
export default defineConfig({
	plugins: [vue()],
	root: '.',
	publicDir: false,
	server: {
		port: 5173,
		strictPort: true,
		host: '127.0.0.1',
	},
	resolve: {
		alias: {
			// Use the full Vue build so test harnesses can use inline templates
			// alongside the compiled SFCs. Both share the same Vue instance.
			vue: fileURLToPath(new URL('./node_modules/vue/dist/vue.esm-browser.prod.js', import.meta.url)),
			'@widgets': fileURLToPath(new URL('./widgets', import.meta.url)),
			'@plugins': fileURLToPath(new URL('./plugins', import.meta.url)),
		},
	},
});