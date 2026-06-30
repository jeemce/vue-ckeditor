// Vitest global setup. Mocks heavy editor packages so unit tests can
// exercise component logic without loading real CKEditor bundles.
import { vi } from 'vitest';

// Provide a stub `window` for the widgets to mount safely.
if (typeof window !== 'undefined') {
	window.CKEDITOR = window.CKEDITOR || {
		replace: vi.fn(() => {
			const handlers = {};
			const inst = {
				_id: 'mock-ckeditor4',
				_data: '',
				on: (event, cb) => { handlers[event] = cb; },
				fire: (event, ...args) => handlers[event]?.(...args),
				setData: vi.fn((v) => { inst._data = v; }),
				getData: vi.fn(() => inst._data),
				setReadOnly: vi.fn(),
				focus: vi.fn(),
				destroy: vi.fn(() => { inst._destroyed = true; }),
			};
			// Simulate CKEditor 4's `instanceReady` so the widget can wire up
			// change/focus/blur listeners (the real editor fires this async
			// after the editable area is ready).
			queueMicrotask(() => handlers['instanceReady']?.());
			return inst;
		}),
		instances: { mock: { destroy: vi.fn() } },
	};
}