export class ClassicEditor {
	static async create(el, config) {
		const ed = new ClassicEditor();
		ed.element = el;
		ed.config = config;
		ed.data = '';
		ed.model = { document: { on: () => {} } };
		ed.editing = { view: { document: { on: () => {} } } };
		return ed;
	}
	setData(v) { this.data = v; }
	getData() { return this.data; }
	enable() {}
	disable() {}
	focus() {}
	destroy() {}
}
export const Bold = function Bold() {};
export const Italic = function Italic() {};
export default { ClassicEditor, Bold, Italic };
