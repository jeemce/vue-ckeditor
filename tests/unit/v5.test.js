import { describe, it, expect, afterEach, vi } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import CKEditor5 from '../../widgets/v5.vue';
import defaultConfig from '../../plugins/v5.json';

// Mock the dynamic ckeditor5 import used inside the SFC. Pre-populate a stub
// class for every plugin name in the default config so resolvePlugins() can
// find them. The widget's `await import('ckeditor5')` goes through Vitest's
// module namespace, which exposes properties via getters — we pre-seed every
// known plugin so the namespace exposes them by name.
vi.mock('ckeditor5', () => {
	const noop = () => {};
	const makePlugin = (name) => {
		const Plugin = function Plugin() {};
		Plugin.pluginName = name;
		return Plugin;
	};
	const destroySpy = vi.fn(function destroy() { this._destroyed = true; });
	class ClassicEditor {
		static instances = [];
		constructor(el) {
			this.element = el;
			this.data = '';
			this._destroyed = false;
			ClassicEditor.instances.push(this);
		}
		static async create(el, config) {
			const ed = new ClassicEditor(el);
			ed.config = config;
			ed.model = { document: { on: noop } };
			ed.editing = { view: { document: { on: noop } } };
			return ed;
		}
		setData(v) { this.data = v; }
		getData() { return this.data; }
		enable() {}
		disable() {}
		focus() {}
	}
	ClassicEditor.prototype.destroy = destroySpy;
	// Build a plugin map from the default config plus a few canonical names.
	const pluginNames = new Set([
		...defaultConfig.plugins,
		'Bold',
		'Italic',
	]);
	const mockExports = { ClassicEditor, __esModule: true };
	for (const name of pluginNames) mockExports[name] = makePlugin(name);
	return mockExports;
});

describe('widget v5 — unit', () => {
	let wrapper;

	afterEach(() => {
		wrapper?.unmount();
		vi.restoreAllMocks();
	});

	it('renders a <div> as the host element', () => {
		wrapper = mount(CKEditor5);
		expect(wrapper.find('div').exists()).toBe(true);
	});

	it('component name is CKEditorWidgetV5', () => {
		wrapper = mount(CKEditor5);
		expect(wrapper.vm.$options.name).toBe('CKEditorWidgetV5');
	});

	it('emits ready with the editor instance', async () => {
		wrapper = mount(CKEditor5, { props: { modelValue: '' } });
		await flushPromises();
		expect(wrapper.emitted('ready')).toBeTruthy();
	});

	it('passes merged config to ClassicEditor.create', async () => {
		wrapper = mount(CKEditor5, {
			props: { config: { toolbar: ['bold'], height: 300 } },
		});
		await flushPromises();
		const inst = wrapper.vm.getInstance();
		expect(inst.config.toolbar).toEqual(['bold']);
		expect(inst.config.height).toBe(300);
		// Defaults still present for unspecified keys
		expect(inst.config.language).toBe(defaultConfig.language);
	});

	it('resolves string plugin names against the ckeditor5 module', async () => {
		const { Bold } = await import('ckeditor5');
		wrapper = mount(CKEditor5, {
			props: { config: { plugins: ['Bold'] } },
		});
		await flushPromises();
		const inst = wrapper.vm.getInstance();
		expect(inst.config.plugins).toContain(Bold);
	});

	it('accepts already-resolved plugin classes', async () => {
		const { Bold } = await import('ckeditor5');
		wrapper = mount(CKEditor5, {
			props: { config: { plugins: [Bold] } },
		});
		await flushPromises();
		const inst = wrapper.vm.getInstance();
		expect(inst.config.plugins).toContain(Bold);
	});

	it('licenseKey prop takes precedence over config.licenseKey', async () => {
		wrapper = mount(CKEditor5, {
			props: {
				modelValue: '',
				licenseKey: 'CUSTOM-KEY',
				config: { licenseKey: 'FROM-CONFIG' },
			},
		});
		await flushPromises();
		const inst = wrapper.vm.getInstance();
		expect(inst.config.licenseKey).toBe('CUSTOM-KEY');
	});

	it('enable/disable is called when readOnly prop changes', async () => {
		wrapper = mount(CKEditor5, { props: { modelValue: '', readOnly: false } });
		await flushPromises();
		const inst = wrapper.vm.getInstance();
		const enableSpy = vi.spyOn(inst, 'enable');
		const disableSpy = vi.spyOn(inst, 'disable');
		await wrapper.setProps({ readOnly: true });
		await wrapper.setProps({ readOnly: false });
		expect(enableSpy).toHaveBeenCalledWith('readOnly');
		expect(disableSpy).toHaveBeenCalledWith('readOnly');
	});

	it('destroy is called on unmount', async () => {
		wrapper = mount(CKEditor5, { props: { modelValue: '' } });
		await flushPromises();
		const inst = wrapper.vm.getInstance();
		wrapper.unmount();
		expect(inst.destroy).toHaveBeenCalled();
	});
});