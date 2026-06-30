# Testing and debugging

The package ships three test tiers, each with a different purpose. This document explains when to use each, how to run them, and the specific debugging recipes we discovered while writing them.

---

## Quick start

```bash
# All tests (unit → browser → integration, stops on first failure)
npm test

# Tier by tier
npm run test:unit
npm run test:browser
npm run test:integration

# Watch mode for a single tier during development
npx vitest watch tests/unit

# Playwright UI mode — step through browser tests interactively
npx playwright test --ui
```

`npm test` runs tiers in this order: **unit → browser → integration**. The order matters: a unit regression is fastest to fix, browser tests need the dev server to come up, and integration tests assume the unit suite is already green.

---

## Tier 1 — Unit tests (`tests/unit/`)

**Purpose:** verify the widget's Vue-side behavior with the engine mocked away. Fast, no network, no DOM quirks.

**Stack:** [Vitest](https://vitest.dev/) + [happy-dom](https://github.com/capricorn86/happy-dom) + [@vue/test-utils](https://test-utils.vuejs.org/).

**What's mocked:**

- v4: `window.CKEDITOR` is stubbed via `tests/setup.js`. `CKEDITOR.replace()` returns a mock editor whose `setData` / `getData` / `setReadOnly` / `destroy` are Vitest spies, and whose `on('instanceReady', cb)` fires the callback on a microtask to mimic CKEditor's real async init.
- v5: `import('ckeditor5')` is mocked via `vi.mock()` so the widget's plugin resolver finds the names it expects. The mock pre-populates every plugin name from `plugins/v5.json` (a `Proxy` doesn't survive Vitest's module-namespace wrapping) and assigns spies to `ClassicEditor.prototype.create` / `destroy`.

**When to add a unit test:** new props, new emits, exposed methods, default-config behavior, watcher behavior (`modelValue`, `readOnly`), and the v-model contract (`update:modelValue` fires on user input).

**Run examples:**

```bash
npx vitest run tests/unit/v4.test.js
npx vitest run tests/unit/v5.test.js --reporter=verbose
```

---

## Tier 2 — Integration tests (`tests/integration/`)

**Purpose:** verify the widget works inside a real Vue app with real `v-model`. The mocks here are sparser than unit tests — they assert lifecycle and data flow rather than every prop.

**Stack:** Vitest + happy-dom + `@vue/test-utils` (no `vi.mock('ckeditor5')` — integration tests go through the real mock harness in `tests/setup.js`).

**What's mocked:**

- v4: a `mockCKEditor()` helper creates a fresh editor stub per test with spies for `setData`, `getData`, `setReadOnly`, `destroy`. The stub's `replace()` schedules `instanceReady` on a microtask so the widget's listener wiring runs.
- v5: the widget's `@ready` event is captured into a global (`globalThis.__lastReady5`) so tests can drive the editor after mount.

**When to add an integration test:** parent → child prop flow, `v-model` round-tripping, `onBeforeUnmount` actually calling `destroy()`, exposed methods reaching the underlying editor.

**Run examples:**

```bash
npx vitest run tests/integration
```

---

## Tier 3 — Browser tests (`tests/browser/`)

**Purpose:** drive a real Chromium against the real CKEditor bundles loaded from `node_modules`. The only tier that catches loading errors, CDN-less offline failures, DOM-level integration bugs, and version mismatches.

**Stack:** [Playwright](https://playwright.dev/) + a Vite dev server (`vite.browser.config.js`) serving the HTML harness pages.

**Pages:**

- `pages/v4.html` — loads `/node_modules/ckeditor4/ckeditor.js` via a `<script>` tag, mounts `<CKEditor4>` with a local plugin list (only plugins actually shipped in the npm package, no iframe mode — uses `divarea` because the npm package does not ship `blank.html`).
- `pages/v5.html` — imports `widgets/v5.vue` via Vite's dev server, mounts `<CKEditor5>`.

**When to add a browser test:** anything that requires real DOM, real CKEditor internals, real key events, or real focus/blur behavior. The browser tests are also the canonical smoke test before publishing.

**Run examples:**

```bash
npx playwright test tests/browser/v4.spec.js
npx playwright test tests/browser/v5.spec.js
npx playwright test --ui                              # interactive
npx playwright test --headed                          # see the browser
npx playwright show-trace test-results/<...>/trace.zip # inspect a failure
```

---

## Debugging recipes

These are the gotchas we actually hit. They're listed here so the next person doesn't lose an afternoon to them.

### "CKEditor 5 plugin not exported from ckeditor5"

The npm `ckeditor5` package is a meta-package — it re-exports from a curated set of `@ckeditor/*` packages. Plugins like `CharacterCount`, `EditorPlaceholder`, `Range`, `Select`, `UI`, `Widont` exist in the wider CKEditor 5 universe but are not re-exported. Toolbar items that depend on them (`outdent`, `indent`) must also be removed.

If you add a plugin to `plugins/v5.json`, verify it's exported:

```bash
node -e "import('ckeditor5').then(m => console.log('PluginName' in m))"
```

### `instanceReady` never fires in tests

The v4 widget wires its listeners inside the `instanceReady` callback. If your mock returns an editor synchronously and never fires the event, the widget will mount but never receive content updates. Fix in `tests/setup.js`:

```js
queueMicrotask(() => handlers['instanceReady']?.());
```

### Two Vue runtimes in browser tests

The widget imports `vue` via Vite's normal resolver; the test page imports `vue.esm-browser.prod.js` directly. These are two different builds and template refs break silently. Fix in `vite.browser.config.js`:

```js
resolve: {
	alias: {
		vue: 'vue/dist/vue.esm-browser.prod.js',
	},
},
```

### Keyboard `type` hangs on CKEditor 5

`page.keyboard.type` simulates real keypresses, which CKEditor 5's heavy plugin pipeline (Autoformat, CloudServices, Fullscreen, SourceEditing) handles one-at-a-time with full event processing. On a long string, the pipeline saturates and the call times out.

Use `page.keyboard.insertText()` instead — it issues a single text-input event and works regardless of plugin load.

```js
await page.keyboard.press('ControlOrMeta+A');
await page.keyboard.press('Delete');
await page.keyboard.insertText('long string that would otherwise hang');
```

### CKEditor 4 `change` event fires late (or never)

In `divarea` mode, CKEditor 4's `change` event is unreliable — it often doesn't fire on per-keystroke edits. The widget listens to three signals to compensate:

1. `change` (programmatic data changes)
2. `afterCommandExec` (every editor command — typing, bold, indent)
3. native `input` on the editable element (paste, drop, IME)

If you see the `modelValue` not updating, check that all three are attached. The editable element is reachable via `instance.editable?.$` or `instance.document?.getBody?.().$`.

### Last character of typed text missing

CKEditor 4's `key` event fires *before* the keystroke is processed, so `getData()` returns the pre-keystroke value. The widget listens to `afterCommandExec` instead, which fires after the command has applied. If a test reads `modelValue` synchronously after `keyboard.type`, add a small `waitForTimeout(200)` so the post-command hook flushes.

### App unmount doesn't reach the widget

`document.getElementById('app').__vue_app__._instance` is `null` in some Vue builds. Use `app.unmount()` directly:

```js
await page.evaluate(async () => {
	const app = document.getElementById('app').__vue_app__;
	if (app) {
		app.unmount();
		await new Promise((r) => setTimeout(r, 500)); // editor.destroy() is async
	}
});
```

### Reading the editor instance in tests

v5 widget exposes the editor via `@ready`:

```js
wrapper.findComponent(CKEditor5).vm.$emit('ready', mockEditor);
```

In the browser, capture it via:

```js
page.evaluate(() => {
	document.getElementById('app').addEventListener('vue:ready', (e) => {
		window.__lastEditor = e.detail;
	});
});
```

---

## CI considerations

- **Browser tests are slow.** They spin up a Vite server, install Chromium, and run 7 specs. Expect ~15–20 seconds end-to-end.
- **CKEditor 4 emits a security warning** on load (`4.22.1 is not secure — consider upgrading to 4.25.1-lts`). The warning is informational; tests ignore it.
- **No network calls in tests.** The browser pages load CKEditor 4 from `/node_modules/ckeditor4/ckeditor.js` and CKEditor 5 from Vite's resolved imports. Nothing hits the CDN.
- **`test-results/` and `playwright-report/`** are gitignored — they regenerate on every run.

---

## When you find a bug

1. **Reproduce in a browser test first.** If it doesn't reproduce there, it's likely a Vue-side bug → unit test. If it only reproduces in browser, write a failing browser test that captures the failure.
2. **Add a debug page** at `tests/browser/pages/debug-<feature>.html` that exercises the specific path. Use `page.on('console', ...)` to capture logs.
3. **Instrument the widget** with `console.log` calls around the suspect area. Strip them before committing.
4. **Run only the failing test** during iteration: `npx playwright test <spec> --grep "<name>"`.
5. **Once fixed**, keep the regression test — make sure it stays in the suite forever.