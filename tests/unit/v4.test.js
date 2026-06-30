import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import CKEditor4 from '../../widgets/v4.vue';
import defaultConfig from '../../plugins/v4.json';

describe('widget v4 — unit', () => {
	let wrapper;

	afterEach(() => {
		wrapper?.unmount();
		vi.restoreAllMocks();
	});

	it('renders a <textarea> as the host element', () => {
		wrapper = mount(CKEditor4);
		expect(wrapper.find('textarea').exists()).toBe(true);
	});

	it('component name is CKEditorWidgetV4', () => {
		wrapper = mount(CKEditor4);
		expect(wrapper.vm.$options.name).toBe('CKEditorWidgetV4');
	});

	it('emits the ready event once CKEDITOR.replace resolves', async () => {
		wrapper = mount(CKEditor4, { props: { modelValue: '' } });
		await flushPromises();
		const events = wrapper.emitted();
		expect(events.ready).toBeTruthy();
		expect(events.ready[0][0]).toBeTypeOf('object');
	});

	it('merges defaultConfig when no config prop is supplied', async () => {
		const replaceSpy = vi.spyOn(window.CKEDITOR, 'replace');
		wrapper = mount(CKEditor4);
		await flushPromises();
		expect(replaceSpy).toHaveBeenCalledTimes(1);
		const passedConfig = replaceSpy.mock.calls[0][1];
		expect(passedConfig.skin).toBe(defaultConfig.skin);
		expect(passedConfig.language).toBe(defaultConfig.language);
	});

	it('user-supplied config overrides defaults', async () => {
		const replaceSpy = vi.spyOn(window.CKEDITOR, 'replace');
		wrapper = mount(CKEditor4, {
			props: { config: { skin: 'kama', height: 400 } },
		});
		await flushPromises();
		const cfg = replaceSpy.mock.calls[0][1];
		expect(cfg.skin).toBe('kama');
		expect(cfg.height).toBe(400);
		expect(cfg.language).toBe(defaultConfig.language);
	});

	it('emits update:modelValue when the editor fires change', async () => {
		wrapper = mount(CKEditor4, { props: { modelValue: '' } });
		await flushPromises();
		const inst = wrapper.vm.getInstance();
		inst.setData('hello world');
		inst.fire('change');
		expect(wrapper.emitted('update:modelValue')[0][0]).toBe('hello world');
	});

	it('setData is called when modelValue prop changes after mount', async () => {
		wrapper = mount(CKEditor4, { props: { modelValue: 'a' } });
		await flushPromises();
		const inst = wrapper.vm.getInstance();
		await wrapper.setProps({ modelValue: 'b' });
		expect(inst.setData).toHaveBeenCalledWith('b');
	});

	it('setReadOnly is called when readOnly prop changes', async () => {
		wrapper = mount(CKEditor4, { props: { modelValue: '', readOnly: false } });
		await flushPromises();
		const inst = wrapper.vm.getInstance();
		await wrapper.setProps({ readOnly: true });
		expect(inst.setReadOnly).toHaveBeenCalledWith(true);
	});

	it('destroy is called on unmount', async () => {
		wrapper = mount(CKEditor4, { props: { modelValue: '' } });
		await flushPromises();
		const inst = wrapper.vm.getInstance();
		wrapper.unmount();
		expect(inst.destroy).toHaveBeenCalled();
	});

	it('emits focus and blur events', async () => {
		wrapper = mount(CKEditor4, { props: { modelValue: '' } });
		await flushPromises();
		const inst = wrapper.vm.getInstance();
		inst.fire('focus');
		inst.fire('blur');
		expect(wrapper.emitted('focus')).toBeTruthy();
		expect(wrapper.emitted('blur')).toBeTruthy();
	});
});