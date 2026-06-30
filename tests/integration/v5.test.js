import { describe, it, expect, afterEach, vi } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { defineComponent, ref, nextTick } from 'vue';
import CKEditor5 from '../../widgets/v5.vue';
import defaultConfig from '../../plugins/v5.json';

// Mock ckeditor5 with a minimal ClassicEditor. Pre-seed every plugin name
// from the default config so resolvePlugins() can find them via the ES module
// namespace that Vitest exposes from this factory.
vi.mock('ckeditor5', () => {
	const makePlugin = (name) => {
		const Plugin = function Plugin() {};
		Plugin.pluginName = name;
		return Plugin;
	};
	const destroySpy = vi.fn(function destroy() { this._destroyed = true; });
	class ClassicEditor {
		constructor(el) { this.element = el; this.data = ''; this._destroyed = false; }
		static async create(el, config) {
			const ed = new ClassicEditor(el);
			ed.config = config;
			ed.model = { document: { _listeners: {}, on(ev, cb) { this._listeners[ev] = cb; } } };
			ed.editing = { view: { document: { on: () => {} } } };
			return ed;
		}
		setData(v) { this.data = v; }
		getData() { return this.data; }
		enable() {}
		disable() {}
		focus() {}
		// Helper used by tests to simulate typing.
		_simulateChange() {
			this.data = this._nextData ?? this.data;
			this.model.document._listeners['change:data']?.();
		}
	}
	ClassicEditor.prototype.destroy = destroySpy;
	const pluginNames = new Set([
		...defaultConfig.plugins,
		'Bold',
		'Italic',
	]);
	const mockExports = { ClassicEditor, __esModule: true };
	for (const name of pluginNames) mockExports[name] = makePlugin(name);
	return mockExports;
});

// Helper: mount a parent that captures the editor instance via the @ready
// event. Returns the wrapper and a getInstance() that resolves once ready.
const mountCapturing = (componentProps) => {
	let captured = null;
	const ready = new Promise((resolve) => {
		const Parent = defineComponent({
			components: { CKEditor5 },
			template: `<CKEditor5 v-bind="allProps" @ready="onReady" />`,
			setup() {
				return {
					allProps: componentProps,
					onReady: (inst) => { captured = inst; resolve(inst); },
				};
			},
		});
		mount(Parent);
	});
	return { ready, getInstance: () => captured };
};

describe('widget v5 — integration', () => {
	let wrapper;

	afterEach(() => {
		wrapper?.unmount();
		vi.restoreAllMocks();
	});

	it('integrates with v-model in a parent component', async () => {
		const text = ref('initial');
		const Parent = defineComponent({
			components: { CKEditor5 },
			template: `<CKEditor5 v-model="text" @ready="onReady" />`,
			setup() {
				return {
					text,
					onReady: (e) => { globalThis.__lastReady5 = e; },
				};
			},
		});
		wrapper = mount(Parent);
		await flushPromises();
		await nextTick();
		const childInst = globalThis.__lastReady5;
		expect(childInst).toBeTruthy();
		childInst._nextData = 'updated content';
		childInst._simulateChange();
		await flushPromises();
		expect(text.value).toBe('updated content');
	});

	it('updates the editor when v-model changes externally', async () => {
		const text = ref('one');
		const Parent = defineComponent({
			components: { CKEditor5 },
			template: `<CKEditor5 v-model="text" @ready="onReady" />`,
			setup() {
				return {
					text,
					onReady: (e) => { globalThis.__lastReady5 = e; },
				};
			},
		});
		wrapper = mount(Parent);
		await flushPromises();
		await nextTick();
		const childInst = globalThis.__lastReady5;
		text.value = 'two';
		await flushPromises();
		expect(childInst.data).toBe('two');
	});

	it('toggles read-only mode via the readOnly prop', async () => {
		const text = ref('');
		const locked = ref(false);
		const Parent = defineComponent({
			components: { CKEditor5 },
			template: `<CKEditor5 v-model="text" :read-only="locked" @ready="onReady" />`,
			setup() {
				return {
					text,
					locked,
					onReady: (e) => { globalThis.__lastReady5 = e; },
				};
			},
		});
		wrapper = mount(Parent);
		await flushPromises();
		await nextTick();
		const childInst = globalThis.__lastReady5;
		const enableSpy = vi.spyOn(childInst, 'enable');
		locked.value = true;
		await flushPromises();
		expect(enableSpy).toHaveBeenCalledWith('readOnly');
	});

	it('resolves string plugin names into actual plugin classes', async () => {
		const text = ref('');
		const cfg = ref({ plugins: ['Bold'] });
		const Parent = defineComponent({
			components: { CKEditor5 },
			template: `<CKEditor5 v-model="text" :config="cfg" @ready="onReady" />`,
			setup() {
				return {
					text,
					cfg,
					onReady: (e) => { globalThis.__lastReady5 = e; },
				};
			},
		});
		wrapper = mount(Parent);
		await flushPromises();
		await nextTick();
		const childInst = globalThis.__lastReady5;
		const { Bold } = await import('ckeditor5');
		expect(childInst.config.plugins).toContain(Bold);
	});

	it('keeps a custom editor class passed via the editor prop', async () => {
		const customEditor = class CustomEd {
			static async create(el, config) {
				const inst = new CustomEd();
				inst.element = el;
				inst.config = config;
				inst.data = '';
				inst.model = { document: { on: () => {} } };
				inst.editing = { view: { document: { on: () => {} } } };
				return inst;
			}
			setData(v) { this.data = v; }
			getData() { return this.data; }
			enable() {}
			disable() {}
			focus() {}
			destroy() {}
		};
		const text = ref('');
		const editor = ref(customEditor);
		const Parent = defineComponent({
			components: { CKEditor5 },
			template: `<CKEditor5 v-model="text" :editor="editor" @ready="onReady" />`,
			setup() {
				return {
					text,
					editor,
					onReady: (e) => { globalThis.__lastReady5 = e; },
				};
			},
		});
		wrapper = mount(Parent);
		await flushPromises();
		await nextTick();
		const childInst = globalThis.__lastReady5;
		expect(childInst).toBeInstanceOf(customEditor);
	});
});