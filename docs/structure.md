# Structure

A walk-through of every file and folder in the package, why each one exists, and what you can safely change.

---

## Top-level layout

```
vue-ckeditor/
├── package.json            # ESM manifest, NPM exports map, JSR config, scripts
├── README.md               # One-screen elevator pitch + quick start
├── widgets/
│   ├── v4.vue              # <CKEditor4>
│   └── v5.vue              # <CKEditor5>
├── plugins/
│   ├── v4.json             # Default CKEditor 4 config
│   └── v5.json             # Default CKEditor 5 config
├── tests/
│   ├── setup.js            # Vitest global setup (window.CKEDITOR stub)
│   ├── unit/               # Tier 1 — widget in isolation, mocks for the engine
│   ├── integration/        # Tier 2 — widget mounted in a Vue app
│   └── browser/            # Tier 3 — Playwright + real Chromium + real CKEditor
├── docs/                   # What you are reading
└── build / test config     # vitest.config.js, playwright.config.js, vite.browser.config.js
```

There is intentionally no `src/` and no `dist/`. The widgets and JSON configs are the package's public surface and are published as-is.

---

## `widgets/v4.vue`

The Vue 3 SFC for `<CKEditor4>`. Source-of-truth components:

- Loads `window.CKEDITOR` from a `<script>` tag (CDN by default, overridable via `scriptUrl`).
- Calls `CKEDITOR.replace(editorEl.value, mergedConfig)` on mount.
- Waits for CKEditor 4's `instanceReady` event before seeding `setData(modelValue)` and wiring listeners — CKEditor creates the editable area during this hook, so anything that touches the DOM has to happen after it.
- Forwards content to `v-model` via three complementary hooks because no single CKEditor 4 event is reliable across versions and editing-area modes:
  - `change` — programmatic data changes.
  - `afterCommandExec` — every editor command (typing, bold, indent, etc.).
  - native `input` on the editable element — paste, drop, IME composition.
- Watches `modelValue` and calls `setData()` only when the new value differs from `getData()`, preventing the emit → watch → emit cycle.
- Watches `readOnly` and forwards it to `editor.setReadOnly()`.
- Cleans up in `onBeforeUnmount` with `editor.destroy(true)`.

The template is a single `<textarea>` with a `ref`. CKEditor 4 replaces its contents in place.

### Public API (v4)

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `modelValue` | `string` | `''` | Use with `v-model` |
| `config` | `object` | `plugins/v4.json` | Shallow-merged over the default |
| `readOnly` | `boolean` | `false` | Toggleable |
| `tagName` | `string` | `'textarea'` | Replaced by CKEditor |
| `id` | `string \| null` | `null` | Forwarded to host element |
| `scriptUrl` | `string` | CKEditor 4 CDN | Pass `''` to use a pre-loaded global |

Events: `update:modelValue`, `ready`, `instance-ready`, `change`, `focus`, `blur`, `destroy`.
Exposed: `getInstance`, `getData`, `setData`, `focus`.

Full reference: [api.md](./api.md).

---

## `widgets/v5.vue`

The Vue 3 SFC for `<CKEditor5>`. Mirrors v4 but for the modern engine:

- Dynamically `import('ckeditor5')` and resolves plugin names against that namespace at mount time. Accepts plugin classes directly OR string names (auto-resolved).
- Calls `ClassicEditor.create(editorEl.value, mergedConfig)` — defaults to `ClassicEditor`, overridable via the `editor` prop for `DecoupledEditor`, `InlineEditor`, `BalloonEditor`, etc.
- Forwards `v-model` via `model.document.on('change:data', ...)`, the canonical CKEditor 5 hook that fires after every model change.
- Cleans up in `onBeforeUnmount` with `await editor.destroy()`.

The template is a `<div>` with `ref`. CKEditor 5 replaces its children with the editor UI; the `<div>` itself stays as the host.

### Public API (v5)

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `modelValue` | `string` | `''` | Use with `v-model` |
| `config` | `object` | `plugins/v5.json` | Merged over the default |
| `readOnly` | `boolean` | `false` | Toggles the editor's `readOnly` command |
| `licenseKey` | `string` | `''` | Overrides `config.licenseKey`; falls back to `GPL` |
| `editor` | `Function \| null` | `null` | Custom editor constructor (e.g. `DecoupledEditor`) |

Events: `update:modelValue`, `ready`, `change:data`, `focus`, `blur`, `destroy`.
Exposed: `getInstance`, `getData`, `setData`, `focus`.

Full reference: [api.md](./api.md).

---

## `plugins/v4.json`

Default CKEditor 4 configuration. A plain JSON object that follows CKEditor 4's own config schema (the `$schema` field at the top points at CKEditor's official config reference).

Notable keys:

- `toolbar` — array of grouped objects defining button rows.
- `plugins` — comma-separated string of plugin names bundled with the standard distribution.
- `extraPlugins` / `removePlugins` — for consumer-side adjustments.
- `skin`, `language`, `height`, `width`, `uiColor`, `readOnly` — appearance and behavior.
- `filebrowserBrowseUrl`, `filebrowserUploadUrl` — file picker endpoints (used by elFinder, CKFinder, etc.).
- `format_tags`, `fontSize_sizes`, `font_names` — formatting options.
- `wordcount` — plugin options object.

Edit this file to change the defaults shipped with the package. Override per-instance via the `config` prop.

---

## `plugins/v5.json`

Default CKEditor 5 configuration. Notable keys:

- `toolbar` — flat array of strings: `['heading', '|', 'bold', 'italic', '|', 'link', '...']`.
- `plugins` — array. May contain ES module classes (imported by the consumer) OR string names (resolved by the widget via `import('ckeditor5')[name]`).
- `licenseKey` — defaults to `'GPL'`. Supply a commercial key to unlock premium features.
- `language`, `placeholder`, `initialData` — UX.
- Nested options: `image.toolbar`, `table.contentToolbar`, `heading.options`, `link.decorators`.

> **Note:** only plugins actually exported by the npm `ckeditor5` meta-package are listed. Names that exist in the broader CKEditor 5 universe but aren't re-exported by the meta-package (`CharacterCount`, `EditorPlaceholder`, `Range`, `Select`, `UI`, `Widont`, `outdent`/`indent`) are intentionally absent.

---

## `tests/`

```
tests/
├── setup.js                 # Vitest globals (window.CKEDITOR stub)
├── unit/
│   ├── v4.test.js
│   └── v5.test.js
├── integration/
│   ├── v4.test.js
│   └── v5.test.js
└── browser/
    ├── pages/
    │   ├── v4.html          # Mounts <CKEditor4> against a real bundle
    │   └── v5.html          # Mounts <CKEditor5> against a real bundle
    ├── v4.spec.js
    └── v5.spec.js
```

### `tests/setup.js`

Runs before every Vitest file. Installs a `window.CKEDITOR` stub on the happy-dom global so the v4 widget's loader resolves without touching the network. The stub's `replace()` schedules an `instanceReady` microtask so the widget's listener wiring actually executes.

### `tests/unit/`

Widget-in-isolation tests. The Vue component is mounted with `@vue/test-utils`, props are passed, and emitted events / exposed methods are asserted. No real CKEditor code runs — only the stub.

### `tests/integration/`

The widget is mounted inside a `defineComponent` with a real `v-model` binding. Spies replace CKEditor 4 / CKEditor 5 APIs to verify the integration between Vue's reactivity and the engine's event system.

### `tests/browser/`

Playwright drives a real Chromium against HTML pages that load the actual CKEditor bundles from `node_modules`. These tests are the only tier that catches loading errors, version mismatches, and DOM-level integration bugs.

---

## `docs/`

```
docs/
├── README.md          # Project overview + CKEditor primer
├── usage.md           # How to use the package
├── api.md             # Full prop / event / method reference
├── structure.md       # This file
├── testing.md         # Running and writing tests
└── specification.md   # Technical specification
```

---

## Test configuration files

| File | Purpose |
| --- | --- |
| `vitest.config.js` | Vue plugin + happy-dom environment + `tests/setup.js` |
| `playwright.config.js` | Test directory, web server command, browser target |
| `vite.browser.config.js` | Serves `tests/browser/**`; aliases `vue` to `vue.esm-browser.prod.js` so the page, the widget, and Vue itself share one runtime |

The Vue alias in `vite.browser.config.js` is load-bearing — without it, the test page imports `vue.esm-browser.prod.js` directly while the widget uses Vite's resolved build, producing two Vue runtimes and broken template refs.

---

## `.gitignore` highlights

```
node_modules/
test-results/
playwright-report/
*.log
```

`test-results/` and `playwright-report/` are Playwright's output artifacts and are regenerated on every run.