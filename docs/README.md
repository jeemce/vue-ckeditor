# vue-ckeditor

Vue 3 SFC wrappers for **CKEditor 4** and **CKEditor 5**, distributed as a single ESM-only package through both **NPM** and **JSR**.

This document covers what the package is, what CKEditor is, the design goals, and where to go next.

---

## What is CKEditor?

[CKEditor](https://ckeditor.com/) is one of the oldest and most widely deployed browser-based rich-text editors. It ships as JavaScript that turns a `<textarea>` (or any DOM node) into a WYSIWYG authoring surface with toolbars, formatting, paste handling, tables, links, media, and more. CKEditor is used by CMSs, forums, intranets, and SaaS products across the web.

The project is developed by [CKSource](https://cksource.com/) and is offered under multiple licenses depending on the version and feature set.

### Official links

- Project home: <https://ckeditor.com/>
- CKEditor 4 docs: <https://ckeditor.com/docs/ckeditor4/latest/index.html>
- CKEditor 5 docs: <https://ckeditor.com/docs/ckeditor5/latest/index.html>
- CKEditor 4 API reference: <https://ckeditor.com/docs/ckeditor4/latest/api/index.html>
- CKEditor 5 API reference: <https://ckeditor.com/docs/ckeditor5/latest/api/index.html>
- Source (CKEditor 4 on GitHub): <https://github.com/ckeditor/ckeditor4>
- Source (CKEditor 5 on GitHub): <https://github.com/ckeditor/ckeditor5>
- NPM `ckeditor4`: <https://www.npmjs.com/package/ckeditor4>
- NPM `ckeditor5`: <https://www.npmjs.com/package/ckeditor5>

### The two major releases

| | CKEditor 4 | CKEditor 5 |
| --- | --- | --- |
| First release | 2012 | 2016 |
| Distribution | Global `<script>` → `window.CKEDITOR` | ES modules, tree-shakeable |
| Plugin format | Comma-separated string of names | ES module class imports |
| Toolbar | Grouped object or flat array | Flat array of names |
| Default license | EULA (free through 4.22.x; 4.23+ is paid LTS) | GPL (with optional commercial key) |
| Editing area | iframe or `divarea` plugin | DOM-only with `editingPipeline` |
| Data model | Direct DOM mutations | Custom MVC tree (`Engine`, `Model`, `View`) |
| Current status | Maintenance — security fixes only | Active development |

Because the two engines differ in nearly every layer (loading, plugins, lifecycle, data model), `vue-ckeditor` ships them as two separate widgets rather than a single abstraction that would have to lie about one of them.

---

## What `vue-ckeditor` is

A Vue 3 SFC package that turns each CKEditor release into a drop-in component:

- `<CKEditor4>` → [`widgets/v4.vue`](./structure.md#widgetsv4vue) — wraps `CKEDITOR.replace()`
- `<CKEditor5>` → [`widgets/v5.vue`](./structure.md#widgetsv5vue) — wraps `ClassicEditor.create()`

Both widgets:

- Accept a `config` prop (object or JSON-backed default) and merge it over a sane shipped default from [`plugins/v4.json`](./structure.md#pluginsv4json) / [`plugins/v5.json`](./structure.md#pluginsv5json).
- Emit `update:modelValue` so `v-model="content"` just works.
- Expose `getInstance`, `getData`, `setData`, and `focus` through `defineExpose` for programmatic access.
- Clean up after themselves on `onBeforeUnmount`.

The two widgets differ in the obvious places — loading strategy, plugin format, API surface — and the [structure document](./structure.md) calls each one out in detail.

---

## Concepts and objectives

### Why two widgets, not one?

CKEditor 4 and CKEditor 5 are different products with different eras of web platform assumptions. A wrapper that pretends both engines are interchangeable would either lie to its users or trap them on the older API. Splitting into `widgets/v4.vue` and `widgets/v5.vue` lets each widget match the conventions of its underlying engine — config schema, plugin resolution, lifecycle events — without compromise.

### Design goals

1. **First-class `v-model`.** No `editor.getData()` boilerplate in application code. Every keystroke (paste, drag, drop, IME, programmatic command) flows through `update:modelValue`.
2. **JSON-first configuration.** A `plugins/<version>.json` file is the source of truth for the default toolbar / plugin list. Authoring apps override via `config` prop, never by editing the source.
3. **ESM-only distribution.** No CommonJS shim, no UMD bundle. The package works with native ESM, Vite, modern Node, and Deno (via JSR).
4. **Dual NPM + JSR.** The same files publish to both registries. `package.json` declares the NPM `exports` map; the `jsr` field declares JSR's view.
5. **Testable in three tiers.** Unit tests cover the widget in isolation with mocks; integration tests mount the widget inside a Vue app; browser tests drive a real Chromium against the real CKEditor bundles.

### Non-goals

- **No opinionated UI chrome.** The widget is a Vue component, not a layout primitive.
- **No custom CKEditor plugin authoring.** Use CKEditor's own tooling for that; this package is purely a Vue bridge.
- **No SSR.** CKEditor 4 needs `window`; CKEditor 5 needs DOM. Both widgets are client-only.
- **No CSS injection.** Skinning stays in the CKEditor config (`skin`, `contentsCss`) so consumers keep full control.

---

## Where to go next

- **Using the package** → [usage.md](./usage.md) and [api.md](./api.md)
- **Folder layout and config** → [structure.md](./structure.md)
- **Running and writing tests** → [testing.md](./testing.md)
- **Technical spec** → [specification.md](./specification.md)