import { describe, it, expect, afterEach, vi } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { defineComponent, ref } from 'vue';
import CKEditor4 from '../../widgets/v4.vue';

// Mock the dynamic ckeditor4 global used inside the SFC.
const mockCKEditor = () => {
	const setDataSpy = vi.fn(function setData(v) { this._data = v; if (this._listeners.change) this._listeners.change(); });
	const getDataSpy = vi.fn(function getData() { return this._data; });
	const setReadOnlySpy = vi.fn();
	const destroySpy = vi.fn();
	const inst = {
		_data: '',
		_listeners: {},
		on(ev, cb) { this._listeners[ev] = cb; },
		fire(ev, ...args) { this._listeners[ev]?.(...args); },
		setData: setDataSpy,
		getData: getDataSpy,
		setReadOnly: setReadOnlySpy,
		focus: vi.fn(),
		destroy: destroySpy,
	};
	// Fire instanceReady asynchronously so the widget wires up its listeners.
	window.CKEDITOR = {
		replace: vi.fn(() => {
			queueMicrotask(() => inst.fire('instanceReady'));
			return inst;
		}),
		instances: { mock: inst },
	};
	return inst;
};

describe('widget v4 — integration', () => {
	let wrapper;

	afterEach(() => {
		wrapper?.unmount();
		vi.restoreAllMocks();
	});

	it('integrates with v-model in a parent component', async () => {
		const inst = mockCKEditor();
		const Parent = defineComponent({
			components: { CKEditor4 },
			template: `<CKEditor4 v-model="text" />`,
			setup() { return { text: ref('initial') }; },
		});
		wrapper = mount(Parent);
		await flushPromises();
		expect(inst.setData).toHaveBeenCalledWith('initial');
		// Simulate user typing
		inst.setData('updated content');
		inst.fire('change');
		await flushPromises();
		expect(wrapper.vm.text).toBe('updated content');
	});

	it('updates the editor when v-model changes externally', async () => {
		const inst = mockCKEditor();
		const Parent = defineComponent({
			components: { CKEditor4 },
			template: `<CKEditor4 v-model="text" />`,
			setup() { return { text: ref('one') }; },
		});
		wrapper = mount(Parent);
		await flushPromises();
		await wrapper.setData({ text: 'two' });
		expect(inst.setData).toHaveBeenCalledWith('two');
	});

	it('respects readOnly toggle from parent', async () => {
		const inst = mockCKEditor();
		const Parent = defineComponent({
			components: { CKEditor4 },
			template: `<CKEditor4 v-model="text" :read-only="locked" />`,
			setup() { return { text: ref(''), locked: ref(false) }; },
		});
		wrapper = mount(Parent);
		await flushPromises();
		await wrapper.setData({ locked: true });
		expect(inst.setReadOnly).toHaveBeenCalledWith(true);
	});

	it('survives remount without leaking instances', async () => {
		const inst = mockCKEditor();
		const Parent = defineComponent({
			components: { CKEditor4 },
			template: `<CKEditor4 v-if="show" v-model="text" />`,
			setup() { return { text: ref(''), show: ref(true) }; },
		});
		wrapper = mount(Parent);
		await flushPromises();
		await wrapper.setData({ show: false });
		await wrapper.setData({ show: true });
		expect(inst.destroy).toHaveBeenCalled();
	});

	it('passes merged config including custom plugins to CKEDITOR.replace', async () => {
		const inst = mockCKEditor();
		const Parent = defineComponent({
			components: { CKEditor4 },
			template: `<CKEditor4 v-model="text" :config="custom" />`,
			setup() {
				return {
					text: ref(''),
					custom: { extraPlugins: 'my-plugin', height: 500 },
				};
			},
		});
		wrapper = mount(Parent);
		await flushPromises();
		const cfg = window.CKEDITOR.replace.mock.calls.at(-1)[1];
		expect(cfg.extraPlugins).toBe('my-plugin');
		expect(cfg.height).toBe(500);
	});
});