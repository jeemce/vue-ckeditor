<!--
	v5.vue — Vue 3 SFC wrapper for CKEditor 5.

	Differences from v4.vue:
	  - Plugins are imported as ES modules from `ckeditor5` (web standards).
	  - Plugins and toolbar are passed as arrays of classes / strings.
	  - Instance API uses `setData`, `getData`, `enable`, `disable`, `destroy`.
	  - `licenseKey` is exposed as a top-level prop for OSS/GPL builds.
-->
<script>
	import { defineComponent, ref, shallowRef, onMounted, onBeforeUnmount, watch } from 'vue';
	import defaultConfig from '../plugins/v5.json';

	// CKEditor 5 is modular. The classic build is the most common entry, but
	// users can swap the editor constructor by passing a fully custom `config`.
	async function resolveEditorClass(customEditor) {
		if (customEditor) return customEditor;
		// Dynamic import so the heavy CKEditor 5 bundle is only loaded when this
		// widget is actually mounted (web-standard ES modules).
		const mod = await import('ckeditor5');
		return mod.ClassicEditor || mod.default?.ClassicEditor || mod.default;
	}

	async function resolvePlugins(spec) {
		// `spec` may be:
		//   - undefined/null           → use defaultConfig.plugins (string list)
		//   - Array<string|Function>   → import strings as ES module members
		//   - Array<Function>          → already-resolved plugin classes
		const list = spec ?? defaultConfig.plugins ?? [];
		if (list.length === 0) return [];
		if (typeof list[0] === 'function') return list;
		const mod = await import('ckeditor5');
		return list.map((name) => {
			if (typeof name === 'function') return name;
			if (mod[name]) return mod[name];
			throw new Error(`[vue-ckeditor v5] Plugin "${name}" not exported from ckeditor5.`);
		});
	}

	export default defineComponent({
		name: 'CkeditorV5',
		props: {
			modelValue: { type: String, default: '' },
			config: { type: Object, default: () => ({ ...defaultConfig }) },
			readOnly: { type: Boolean, default: false },
			licenseKey: { type: String, default: '' },
			editor: { type: Function, default: null },
		},
		emits: [
			'update:modelValue',
			'ready',
			'change:data',
			'focus',
			'blur',
			'destroy',
		],
		setup(props, { emit, expose }) {
			const editorEl = ref(null);
			const instance = shallowRef(null);

			const buildConfig = async () => {
				const plugins = await resolvePlugins(props.config.plugins);
				const toolbar = props.config.toolbar ?? defaultConfig.toolbar;
				const language = props.config.language ?? defaultConfig.language;
				return {
					...defaultConfig,
					...props.config,
					plugins,
					toolbar,
					language,
					licenseKey: props.licenseKey || props.config.licenseKey || defaultConfig.licenseKey,
				};
			};

		onMounted(async () => {
			// SSR guard
			if (typeof window === 'undefined') {
				console.warn('[vue-ckeditor v5] CKEditor 5 requires a browser environment (SSR not supported).');
				return;
			}
			if (!editorEl.value) return;

			try {
				const EditorClass = await resolveEditorClass(props.editor);
				const config = await buildConfig();
				instance.value = await EditorClass.create(editorEl.value, config);
			} catch (err) {
				console.error('[vue-ckeditor v5] Failed to create editor:', err);
				return;
			}
				instance.value.setData(props.modelValue || '');
				instance.value.model.document.on('change:data', () => {
					const data = instance.value.getData();
					emit('update:modelValue', data);
					emit('change:data', data);
				});
				instance.value.editing.view.document.on('focus', () => emit('focus'));
				instance.value.editing.view.document.on('blur', () => emit('blur'));
				if (props.readOnly) instance.value.enable('readOnly');
				emit('ready', instance.value);
			});

			onBeforeUnmount(() => {
				if (instance.value) {
					instance.value.destroy();
					instance.value = null;
					emit('destroy');
				}
			});

			watch(
				() => props.modelValue,
				(val) => {
					if (instance.value && instance.value.getData() !== val) {
						instance.value.setData(val ?? '');
					}
				},
			);

			watch(
				() => props.readOnly,
				(val) => {
					if (!instance.value) return;
					if (val) instance.value.enable('readOnly');
					else instance.value.disable('readOnly');
				},
			);

			expose({
				getInstance: () => instance.value,
				focus: () => instance.value && instance.value.focus(),
				getData: () => (instance.value ? instance.value.getData() : ''),
				setData: (val) => instance.value && instance.value.setData(val),
			});

			return { editorEl };
		},
	});
</script>

<template>
	<div ref="editorEl" :data-readonly="readOnly || null"></div>
</template>