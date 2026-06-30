# API Reference

## `<CKEditor4>` — `widgets/v4.vue`

### Props

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `modelValue` | `string` | `''` | Editor HTML content. Use with `v-model`. |
| `config` | `object` | `plugins/v4.json` | CKEditor 4 config object. Merged over defaults. |
| `readOnly` | `boolean` | `false` | Toggle the editor between editable and locked. |
| `tagName` | `string` | `'textarea'` | HTML tag CKEditor 4 replaces. |
| `id` | `string \| null` | `null` | Optional DOM id for the host element. |
| `scriptUrl` | `string` | CDN URL | Where to load CKEditor 4 from. |

### Events

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `string` | Required for `v-model`. |
| `ready` | `CKEDITOR.editor` | Editor constructed and configured. |
| `instance-ready` | `CKEDITOR.editor` | Fired by CKEditor's `instanceReady`. |
| `change` | `string` | Editor content changed. |
| `focus` | — | Editor focused. |
| `blur` | — | Editor blurred. |
| `destroy` | — | Editor torn down on unmount. |

### Exposed methods

| Method | Description |
| --- | --- |
| `getInstance()` | Returns the underlying `CKEDITOR.editor` or `null`. |
| `getData()` | Returns current HTML. |
| `setData(html)` | Replaces editor content. |
| `focus()` | Focuses the editor. |

## `<CKEditor5>` — `widgets/v5.vue`

### Props

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `modelValue` | `string` | `''` | Editor HTML content. Use with `v-model`. |
| `config` | `object` | `plugins/v5.json` | CKEditor 5 config. `plugins` may be `string[]` (resolved via `import('ckeditor5')`) or class `Array<Function>`. |
| `readOnly` | `boolean` | `false` | Toggles the editor's `readOnly` command. |
| `licenseKey` | `string` | `''` | Overrides `config.licenseKey`; falls back to default `GPL`. |
| `editor` | `Function \| null` | `null` | Custom editor constructor. Defaults to `ClassicEditor` from `ckeditor5`. |

### Events

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `string` | Required for `v-model`. |
| `ready` | `Editor` | Editor mounted. |
| `change:data` | `string` | Editor data changed. |
| `focus` | — | Editing view focused. |
| `blur` | — | Editing view blurred. |
| `destroy` | — | Editor torn down on unmount. |

### Exposed methods

| Method | Description |
| --- | --- |
| `getInstance()` | Returns the underlying CKEditor 5 `Editor` or `null`. |
| `getData()` | Returns current HTML. |
| `setData(html)` | Replaces editor content. |
| `focus()` | Focuses the editing root. |

## Configuration files

### `plugins/v4.json`

Standard CKEditor 4 config. Notable keys:

- `toolbar`, `toolbarGroups` — toolbar layout.
- `plugins`, `extraPlugins`, `removePlugins` — comma-separated plugin names.
- `skin`, `language`, `height`, `width`, `uiColor`, `readOnly`.
- `filebrowserBrowseUrl`, `filebrowserUploadUrl` — file picker endpoints.
- `format_tags`, `fontSize_sizes`, `font_names` — formatting options.
- `wordcount` — plugin options object.

### `plugins/v5.json`

Standard CKEditor 5 config. Notable keys:

- `toolbar` — flat array of strings (e.g. `['bold', 'italic', '|', 'link']`).
- `plugins` — string array (auto-resolved via `import('ckeditor5')`) or class array.
- `licenseKey` — defaults to `GPL`.
- `language`, `placeholder`, `initialData`.
- Nested options: `image.toolbar`, `table.contentToolbar`, `heading.options`, `link.decorators`.
- `removePlugins`, `extraPlugins` — array form (unlike v4).