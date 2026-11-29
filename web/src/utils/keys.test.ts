import { expect, test } from 'vitest';
import { isCloseKey } from './keys';

const key = (init: KeyboardEventInit, target?: EventTarget) => {
    const event = new KeyboardEvent('keydown', { cancelable: true, ...init });
    if (target) Object.defineProperty(event, 'target', { value: target });
    return event;
};

test('Escape closes the device', () => {
    expect(isCloseKey(key({ key: 'Escape' }))).toBe(true);
    expect(isCloseKey(key({ key: 'Enter' }))).toBe(false);
});

test('Escape handled elsewhere (defaultPrevented) or typed in an input does not close', () => {
    const handled = key({ key: 'Escape' });
    handled.preventDefault();
    expect(isCloseKey(handled)).toBe(false);
    expect(isCloseKey(key({ key: 'Escape' }, document.createElement('input')))).toBe(false);
});
