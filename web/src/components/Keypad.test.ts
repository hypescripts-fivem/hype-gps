import { afterEach, expect, test } from 'vitest';
import { createApp, h, ref } from 'vue';
import Keypad from './Keypad.vue';

let cleanup: (() => void) | undefined;
afterEach(() => cleanup?.());

test('handled keys are preventDefault-ed so a focused keypad button is not clicked too', () => {
    const value = ref('3');
    const root = document.createElement('div');
    document.body.appendChild(root);
    const app = createApp({ render: () => h(Keypad, { modelValue: value.value, maxLength: 3, 'onUpdate:modelValue': (v: string) => (value.value = v) }) });
    app.mount(root);
    cleanup = () => app.unmount();

    for (const k of ['7', 'Enter', 'Backspace']) {
        const event = new KeyboardEvent('keydown', { key: k, cancelable: true });
        window.dispatchEvent(event);
        expect(event.defaultPrevented).toBe(true);
    }
});

test('keypad buttons do not take focus on mouse down', () => {
    const root = document.createElement('div');
    document.body.appendChild(root);
    const app = createApp({ render: () => h(Keypad, { modelValue: '', maxLength: 3 }) });
    app.mount(root);
    cleanup = () => app.unmount();
    const button = root.querySelector('button')!;
    const down = new MouseEvent('mousedown', { cancelable: true, bubbles: true });
    button.dispatchEvent(down);
    expect(down.defaultPrevented).toBe(true);
});
