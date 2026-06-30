# vue-ckeditor

A Vue 3 SFC wrapper for **CKEditor 4** and **CKEditor 5** that keeps every configuration option out of code and into JSON files or plain JS objects.

- Distinguishes the two engines with two separate widgets: [`widgets/v4.vue`](widgets/v4.vue) and [`widgets/v5.vue`](widgets/v5.vue).
- Default configuration lives in [`plugins/v4.json`](plugins/v4.json) and [`plugins/v5.json`](plugins/v5.json).
- Distributed on both **NPM** and **JSR** as ESM.

## Install

```sh
# NPM
npm install vue-ckeditor

# JSR (Deno, Bun, modern Node)
npx jsr add vue-ckeditor
```

## Quick start

```vue
<script setup>
	import { ref } from 'vue';
	import CKEditor4 from 'vue-ckeditor/widgets/v4.vue';
	// import CKEditor5 from 'vue-ckeditor/widgets/v5.vue';

	const content = ref('<p>Hello!</p>');
</script>

<template>
	<CKEditor4 v-model="content" />
</template>
```

## Documentation

- [Usage guide](docs/usage.md) — wiring with `v-model`, custom config, file uploads.
- [API reference](docs/api.md) — props, events, exposed methods.

## Testing

```sh
npm run test:unit         # Vitest + @vue/test-utils
npm run test:browser      # Playwright (real Chromium)
npm run test:integration  # Vitest with Vue parent components
npm test                  # all of the above
```

## Project layout

```
.
├── package.json        # NPM + JSR manifest (ESM)
├── widgets/
│   ├── v4.vue          # CKEditor 4 wrapper (CDN, window.CKEDITOR)
│   └── v5.vue          # CKEditor 5 wrapper (ES module imports)
├── plugins/
│   ├── v4.json         # CKEditor 4 default config
│   └── v5.json         # CKEditor 5 default config
├── tests/
│   ├── unit/           # Component logic (Vitest)
│   ├── browser/        # Real browser (Playwright)
│   └── integration/    # v-model + form integration (Vitest)
└── docs/
    ├── usage.md
    └── api.md
```

## License

MIT. CKEditor 4 and CKEditor 5 are governed by their own licenses; see [ckeditor.com](https://ckeditor.com) for details. The default `licenseKey` in `plugins/v5.json` is `GPL`; supply your own commercial key for non-GPL builds.