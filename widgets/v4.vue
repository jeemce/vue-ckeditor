<!--
	v4.vue — Vue 3 SFC wrapper for CKEditor 4.

	Differences from v5.vue:
	  - CKEditor 4 ships as a global (`window.CKEDITOR`) loaded by <script> tag.
	  - Plugins and toolbar are configured as strings, not ES module imports.
	  - Instance API uses `setData`, `getData`, `setReadOnly`, `destroy`.
-->
<script>
	import { defineComponent, ref, shallowRef, onMounted, onBeforeUnmount, watch } from 'vue';
	import defaultConfig from '../plugins/v4.json';

	const DEFAULT_CDN = 'https://cdn.ckeditor.com/4.25.1-lts/full/ckeditor.js';

	// Load CKEditor 4 once, globally. Returns the global CKEDITOR namespace.
	const ckeditorLoader = (() => {
		let promise = null;
		return (url) => {
			if (typeof window === 'undefined') {
				return Promise.reject(new Error('CKEditor 4 requires a browser environment.'));
			}
			if (window.CKEDITOR) return Promise.resolve(window.CKEDITOR);
			if (promise) return promise;
			promise = new Promise((resolve, reject) => {
				const script = document.createElement('script');
				script.src = url;
				script.async = true;
				script.onload = () => resolve(window.CKEDITOR);
				script.onerror = () => {
					promise = null;
					reject(new Error(`Failed to load CKEditor 4 from ${url}`));
				};
				document.head.appendChild(script);
			});
			return promise;
		};
	})();

	export default defineComponent({
		name: 'CKEditorWidgetV4',
		props: {
			modelValue: { type: String, default: '' },
			config: { type: Object, default: () => ({ ...defaultConfig }) },
			readOnly: { type: Boolean, default: false },
			tagName: { type: String, default: 'textarea' },
			id: { type: String, default: null },
			scriptUrl: { type: String, default: DEFAULT_CDN },
		},
		emits: [
			'update:modelValue',
			'ready',
			'instance-ready',
			'change',
			'focus',
			'blur',
			'destroy',
		],
		setup(props, { emit, expose }) {
			const editorEl = ref(null);
			const instance = shallowRef(null);

			const mergeConfig = () => {
				// Preserve caller-provided keys while applying sensible defaults.
				return {
					...defaultConfig,
					...props.config,
					readOnly: props.readOnly || props.config.readOnly || false,
				};
			};

			// Forward CKEditor 4's content as our v-model. CKEditor 4's `change`
			// event is unreliable across versions and editing-area modes (it
			// often doesn't fire on simple keystroke edits in `divarea` mode).
			// We combine three signals:
			//   - `change`: fires on programmatic data changes.
			//   - `afterCommandExec`: fires after every editor command (typing,
			//     bold, indent, etc.) completes — a reliable post-edit hook.
			//   - DOM `input` on the editable element: catches paste, drop,
			//     IME composition, and any path that bypasses commands.
			const emitChange = () => {
				if (!instance.value) return;
				const data = instance.value.getData();
				emit('update:modelValue', data);
				emit('change', data);
			};

			onMounted(async () => {
				const CKEDITOR = await ckeditorLoader(props.scriptUrl);
				if (!editorEl.value) return;
				const merged = mergeConfig();
				instance.value = CKEDITOR.replace(editorEl.value, merged);
				// Wait for the editor to finish initializing before seeding data
				// and attaching listeners. CKEditor 4 creates the editable area
				// (iframe or divarea) during `instanceReady`, so setData and
				// change events must be wired up then.
				instance.value.on('instanceReady', () => {
					instance.value.setData(props.modelValue || '');
					instance.value.on('change', emitChange);
					instance.value.on('afterCommandExec', emitChange);
					instance.value.on('focus', () => emit('focus'));
					instance.value.on('blur', () => emit('blur'));
					// The editable element is also a real DOM node — listen for
					// native `input` events as a reliable fallback that covers
					// paste, drop, drag, IME composition, etc. CKEditor 4's
					// `editable` API exposes the element as a `$` accessor or
					// through `document.getBody()` depending on version.
					let editableEl = null;
					try {
						editableEl = instance.value.editable?.$ || instance.value.editable?.()?.$;
					} catch (e) { /* not available */ }
					if (!editableEl) {
						try {
							editableEl = instance.value.document?.getBody?.().$;
						} catch (e) { /* not available */ }
					}
					if (editableEl && editableEl.addEventListener) {
						editableEl.addEventListener('input', emitChange);
					}
					emit('instance-ready', instance.value);
				});
				emit('ready', instance.value);
			});

			onBeforeUnmount(() => {
				if (instance.value) {
					try {
						instance.value.destroy(true);
					} catch (err) {
						console.warn('[vue-ckeditor v4] destroy error:', err);
					}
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
					if (instance.value) instance.value.setReadOnly(Boolean(val));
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
	<textarea
		ref="editorEl"
		:name="id"
		:readonly="readOnly || null"
	></textarea>
</template>