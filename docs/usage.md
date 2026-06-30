# Usage

## Choosing the widget

CKEditor 4 and CKEditor 5 use different APIs, plugin systems, and build pipelines. Pick one explicitly:

```vue
<script setup>
	import CKEditor4 from 'vue-ckeditor/widgets/v4.vue';
	// or
	import CKEditor5 from 'vue-ckeditor/widgets/v5.vue';
</script>
```

| Feature | `widgets/v4.vue` | `widgets/v5.vue` |
| --- | --- | --- |
| Loading | `<script>` tag from CDN (`window.CKEDITOR`) | Dynamic ES module import (`import('ckeditor5')`) |
| Plugins | Comma-separated string | ES module classes (resolved from string names) |
| Toolbar | Grouped object or flat array | Flat array of string names |
| License | Per CKEditor 4 EULA | `GPL` by default; supply a commercial key |
| Read-only API | `setReadOnly(bool)` | `enable('readOnly')` / `disable('readOnly')` |

## Default configuration

Both widgets merge their default config from the corresponding JSON file at the top of the source:

```js
// widgets/v4.vue
import defaultConfig from '../plugins/v4.json';
```

```js
// widgets/v5.vue
import defaultConfig from '../plugins/v5.json';
```

Override any field with the `config` prop — your values win:

```vue
<CKEditor4 :config="{ skin: 'kama', height: 400, extraPlugins: 'my-plugin' }" />
<CKEditor5 :config="{ toolbar: ['bold', 'italic'], licenseKey: 'ABC-123' }" />
```

## v-model

Both widgets support `v-model` out of the box:

```vue
<CKEditor5 v-model="content" />
```

They also expose `@ready`, `@change`, `@focus`, `@blur`, and `@destroy` events.

## Programmatic access

Every instance exposes `getInstance`, `getData`, `setData`, and `focus` through `defineExpose`:

```vue
<script setup>
	import { ref } from 'vue';
	import CKEditor5 from 'vue-ckeditor/widgets/v5.vue';

	const editor = ref(null);
	const save = () => fetch('/api/save', { method: 'POST', body: editor.value.getData() });
</script>

<template>
	<CKEditor5 ref="editor" />
	<button @click="save">Save</button>
</template>
```

## CKEditor 5 with custom plugins

Pass plugin classes (or their string names) via `config.plugins`:

```vue
<script setup>
	import { Bold, Italic, Essentials, Paragraph } from 'ckeditor5';
	import CKEditor5 from 'vue-ckeditor/widgets/v5.vue';
</script>

<template>
	<CKEditor5 :config="{ plugins: [Essentials, Paragraph, Bold, Italic] }" />
</template>
```

## CKEditor 4 from a self-hosted bundle

The default CDN URL is `https://cdn.ckeditor.com/4.25.1-lts/full/ckeditor.js`. Override with `scriptUrl`:

```vue
<CKEditor4 script-url="/static/ckeditor/ckeditor.js" />
```

## Read-only mode

Toggle `readOnly` at any time — the widget forwards it to the underlying engine:

```vue
<CKEditor5 v-model="content" :read-only="isLocked" />
```