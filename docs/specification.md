# Technical specification

Authoritative technical reference for `vue-ckeditor`. Covers the public contract, internal invariants, lifecycle, dependency graph, and compatibility matrix.

---

## 1. Package identity

| Field | Value |
| --- | --- |
| `name` | `vue-ckeditor` |
| `version` | `1.0.0` |
| `type` | `module` (ESM only) |
| `license` | MIT |
| `engines.node` | `>=18` |
| `peerDependencies` | `vue ^3.4.0` |
| `dependencies` | `ckeditor5: *` |
| `devDependencies` | `@playwright/test`, `@vitejs/plugin-vue`, `@vue/test-utils`, `ckeditor4 ^4.22.1`, `happy-dom`, `vite`, `vitest` |

The package is published to **two registries**: NPM (`exports` map in `package.json`) and JSR (`jsr` field in `package.json`). Both point at the same on-disk files.

---

## 2. Public surface (exports)

```
vue-ckeditor
├── /widgets/v4.vue    → ./widgets/v4.vue    (NPM + JSR)
├── /widgets/v5.vue    → ./widgets/v5.vue    (NPM + JSR)
├── /plugins/v4.json   → ./plugins/v4.json   (NPM + JSR)
└── /plugins/v5.json   → ./plugins/v5.json   (NPM + JSR)
```

The `main` and `module` fields in `package.json` are best-effort pointers for consumers who `import 'vue-ckeditor'` without a subpath. Real consumers should always import the subpath.

---

## 3. Component contract

### 3.1 `<CKEditor4>` — `widgets/v4.vue`

#### Props

| Name | Type | Default | Required | Notes |
| --- | --- | --- | --- | --- |
| `modelValue` | `string` | `''` | no | v-model source |
| `config` | `object` | spread of `plugins/v4.json` | no | Shallow-merged over the default |
| `readOnly` | `boolean` | `false` | no | Forwarded to `editor.setReadOnly()` |
| `tagName` | `string` | `'textarea'` | no | Host element type |
| `id` | `string \| null` | `null` | no | DOM id |
| `scriptUrl` | `string` | `https://cdn.ckeditor.com/4.25.1-lts/full/ckeditor.js` | no | Pass `''` to use an already-loaded `window.CKEDITOR` |

#### Events

| Event | Payload | When |
| --- | --- | --- |
| `update:modelValue` | `string` | After every content change (v-model) |
| `ready` | `CKEDITOR.editor` | `onMounted` completes — CKEditor not yet ready |
| `instance-ready` | `CKEDITOR.editor` | CKEditor's `instanceReady` fires |
| `change` | `string` | Editor content changed |
| `focus` | — | Editor focused |
| `blur` | — | Editor blurred |
| `destroy` | — | `onBeforeUnmount` cleanup |

#### Exposed (`defineExpose`)

| Method | Returns | Behavior |
| --- | --- | --- |
| `getInstance()` | `CKEDITOR.editor \| null` | Underlying editor |
| `getData()` | `string` | Current HTML |
| `setData(html)` | — | Replace content |
| `focus()` | — | Focus the editor |

#### Lifecycle invariants

1. `onMounted` runs `CKEDITOR.replace(host, config)` and stores the instance in a `shallowRef`.
2. All listeners (`change`, `afterCommandExec`, `focus`, `blur`, native `input` on the editable element) are attached **inside** the `instanceReady` callback because CKEditor 4 creates the editable area during that hook.
3. Initial `setData(props.modelValue)` happens **inside** `instanceReady`, **before** the listeners are registered, so the initial seed does not trigger `update:modelValue`.
4. The `modelValue` watcher compares `editor.getData()` to the incoming value and only calls `setData` when they differ. This breaks the emit → watcher → emit loop.
5. `onBeforeUnmount` calls `editor.destroy(true)` inside `try/catch` (some CKEditor 4 builds throw on destroy when the host is already gone).

### 3.2 `<CKEditor5>` — `widgets/v5.vue`

#### Props

| Name | Type | Default | Required | Notes |
| --- | --- | --- | --- | --- |
| `modelValue` | `string` | `''` | no | v-model source |
| `config` | `object` | spread of `plugins/v5.json` | no | Merged over the default |
| `readOnly` | `boolean` | `false` | no | Toggles editor's `readOnly` command |
| `licenseKey` | `string` | `''` | no | Overrides `config.licenseKey`; falls back to `'GPL'` |
| `editor` | `Function \| null` | `null` | no | Custom constructor (e.g. `DecoupledEditor`) |

#### Events

| Event | Payload | When |
| --- | --- | --- |
| `update:modelValue` | `string` | After every model change |
| `ready` | `Editor` | `ClassicEditor.create()` resolves |
| `change:data` | `string` | Data changed |
| `focus` | — | Editing root focused |
| `blur` | — | Editing root blurred |
| `destroy` | — | `editor.destroy()` resolves |

#### Exposed

| Method | Returns |
| --- | --- |
| `getInstance()` | `Editor \| null` |
| `getData()` | `string` |
| `setData(html)` | `Promise<void>` |
| `focus()` | — |

#### Lifecycle invariants

1. `onMounted` dynamically `import('ckeditor5')` and resolves any string-named plugins against that namespace.
2. If `props.editor` is supplied, it is used; otherwise `ClassicEditor` from the `ckeditor5` import.
3. `ClassicEditor.create(host, mergedConfig)` is awaited; the resulting instance is stored in a `shallowRef`.
4. `setData(props.modelValue)` runs before the `change:data` listener is attached, so the initial seed is silent.
5. `change:data` is registered on `editor.model.document` — the canonical CKEditor 5 hook that fires after every model change.
6. `onBeforeUnmount` awaits `editor.destroy()` and clears the ref.

---

## 4. Configuration files

### 4.1 `plugins/v4.json`

A standard CKEditor 4 config object. The widget imports it at the top of `widgets/v4.vue` and shallow-merges over it at runtime.

Schema reference: <https://ckeditor.com/docs/ckeditor4/latest/api/CKEDITOR_config.js.html>

### 4.2 `plugins/v5.json`

A standard CKEditor 5 config object. The widget imports it at the top of `widgets/v5.vue` and shallow-merges over it.

Plugins may be:

- **String names** — resolved against the `ckeditor5` namespace at runtime.
- **Class references** — imported by the consumer and passed via the `config` prop.

---

## 5. Build and dependency graph

```
┌──────────────────────────────────────────────────────┐
│  Consumer (Vite, Webpack, Deno, native ESM)          │
└────────────────┬─────────────────────────────────────┘
                 │ import 'vue-ckeditor/widgets/v4.vue'
                 ▼
┌──────────────────────────────────────────────────────┐
│  widgets/v4.vue (SFC)                                │
│   ├─ defineComponent                                 │
│   ├─ import plugins/v4.json                          │
│   └─ runtime:                                        │
│        ├─ ckeditorLoader() ── <script> → window      │
│        └─ CKEDITOR.replace(host, mergedConfig)       │
└────────────────┬─────────────────────────────────────┘
                 │ global
                 ▼
┌──────────────────────────────────────────────────────┐
│  window.CKEDITOR (CDN or self-hosted bundle)         │
└──────────────────────────────────────────────────────┘
```

v5 is identical in shape except:

- No `<script>` tag; the widget does `await import('ckeditor5')`.
- `ClassicEditor.create()` instead of `CKEDITOR.replace()`.

---

## 6. Test architecture

| Tier | Stack | Scope | Mocked | Time |
| --- | --- | --- | --- | --- |
| Unit | Vitest + happy-dom + `@vue/test-utils` | Widget Vue logic | `window.CKEDITOR`, `ckeditor5` | <100 ms |
| Integration | Vitest + happy-dom + `@vue/test-utils` | Widget + Vue app | `window.CKEDITOR` (per-test) | <100 ms |
| Browser | Playwright + Vite dev server | Real DOM + real CKEditor | None | ~10 s |

### 6.1 Coverage matrix

| Behavior | Unit | Integration | Browser |
| --- | --- | --- | --- |
| Default config merge | ✓ | | |
| `modelValue` initial seed | ✓ | ✓ | ✓ |
| `v-model` round-trip on input | ✓ | ✓ | ✓ |
| `readOnly` toggle | ✓ | ✓ | |
| `onBeforeUnmount` cleanup | ✓ | ✓ | ✓ (v5) |
| Plugin resolution from strings | ✓ | | ✓ |
| `instanceReady` lifecycle | ✓ | ✓ | ✓ |
| CDN / loader path | | | ✓ |
| CKEditor 4 `divarea` mode | | | ✓ |
| CKEditor 5 model events | | | ✓ |

---

## 7. Compatibility matrix

| Component | Tested with |
| --- | --- |
| Node | 18+ |
| Vue | 3.4+ |
| CKEditor 4 | 4.22.1 (last pre-LTS) — works with any 4.x |
| CKEditor 5 | npm `ckeditor5` meta-package (current) |
| Vite | 5.x |
| Vitest | 1.x |
| Playwright | 1.45+ |
| happy-dom | 14.x |

> **CKEditor 4 LTS note:** versions 4.23+ require a commercial license. The package's tests pin to 4.22.1 to remain MIT-clean. Production users on 4.23+ must supply their own license key.

---

## 8. Failure modes and recovery

| Symptom | Cause | Fix |
| --- | --- | --- |
| Editor blank, no errors | `CKEDITOR` not loaded; `scriptUrl` unreachable | Check `<script>` tag, network, or pass `''` and pre-load globally |
| `Plugin 'X' not exported from ckeditor5` | Plugin name not in meta-package | Remove from `plugins/v5.json` or import the plugin as a class |
| v-model doesn't update on paste | Missing native `input` listener | Already handled in v4 widget; check editable element access |
| Tests hang on `keyboard.type` | Heavy CKEditor 5 plugin set saturates keypress pipeline | Use `keyboard.insertText` instead |
| App.unmount() doesn't destroy editor | `app._instance` is `null` | Use `app.unmount()` directly |
| `change` event not firing (v4) | `divarea` mode | Already mitigated — widget listens to `afterCommandExec` + native `input` |
| Last char of typed text missing | `key` event fires pre-keystroke | Read `modelValue` after a short `waitForTimeout` |

---

## 9. Security and licensing

- Package license: **MIT**.
- Default CKEditor 4 source: **CDN at 4.25.1-lts** (commercial). For tests, the local `ckeditor4` npm package (4.22.1, pre-LTS, MIT-compatible) is used.
- Default CKEditor 5 source: **GPL**. Pass `licenseKey` to enable commercial features.
- The CKEditor 4 distribution loads a security warning on the console for pre-LTS builds. This is informational only.

---

## 10. Versioning

This document follows the package version (`1.0.0`). Breaking changes to:

- Any prop signature
- The exports map
- The events list
- The shape of `plugins/*.json`

…will bump the major version. Additions (new props with defaults, new optional events) are minor-version changes.

---

## 11. Future work

Possible directions, none committed:

- Decoupled / inline / balloon editor support is already half-built via the `editor` prop on `<CKEditor5>`; it could be promoted to a `type` enum with a default.
- SSR-safe lazy import path for environments that don't ship `window`.
- TypeScript declarations (`types/index.d.ts`) for both widgets.
- Storybook for visual regression testing.
- CI workflow for NPM + JSR publish on tagged releases.