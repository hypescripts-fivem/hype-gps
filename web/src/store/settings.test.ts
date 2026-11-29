import { beforeEach, expect, test, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { useSettingsStore } from './settings';

vi.mock('../utils/nui', () => ({ FetchNUI: vi.fn(async () => ({ success: true })), isNative: false }));

const KEY = 'hype-gps:settings';

beforeEach(() => {
    setActivePinia(createPinia());
    localStorage.clear();
    vi.restoreAllMocks();
});

test('Load: lua settings win over localStorage and get persisted', () => {
    localStorage.setItem(KEY, JSON.stringify({ theme: 'dark', sound: true }));
    const settings = useSettingsStore();
    settings.Load({ theme: 'light', sound: false });
    expect(settings.theme).toBe('light');
    expect(settings.sound).toBe(false);
    expect(JSON.parse(localStorage.getItem(KEY)!)).toEqual({ theme: 'light', sound: false });
});

test('Load: no lua settings → localStorage', () => {
    localStorage.setItem(KEY, JSON.stringify({ theme: 'light', sound: false }));
    const settings = useSettingsStore();
    settings.Load();
    expect(settings.theme).toBe('light');
    expect(settings.sound).toBe(false);
});

test('Load: corrupt JSON or invalid theme → defaults dark/true', () => {
    localStorage.setItem(KEY, '{not json');
    const settings = useSettingsStore();
    settings.Load();
    expect(settings.theme).toBe('dark');
    expect(settings.sound).toBe(true);

    localStorage.setItem(KEY, JSON.stringify({ theme: 'neon', sound: 'yes' }));
    settings.Load();
    expect(settings.theme).toBe('dark');
    expect(settings.sound).toBe(true);
});

test('Load: localStorage.getItem throws → defaults', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
        throw new Error('blocked');
    });
    const settings = useSettingsStore();
    expect(() => settings.Load()).not.toThrow();
    expect(settings.theme).toBe('dark');
});

test('Set theme light → applied to document', () => {
    const settings = useSettingsStore();
    settings.Set({ theme: 'light' });
    expect(document.documentElement.dataset.theme).toBe('light');
});

test('Set theme dark → no data-theme attribute on html', () => {
    const settings = useSettingsStore();
    settings.Set({ theme: 'light' });
    settings.Set({ theme: 'dark' });
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);
});

test('Load: empty Lua settings ([] or {}) does not override localStorage', () => {
    localStorage.setItem(KEY, JSON.stringify({ theme: 'light', sound: false }));
    const settings = useSettingsStore();
    settings.Load([] as never);
    expect(settings.theme).toBe('light');
    settings.Load({} as never);
    expect(settings.sound).toBe(false);
    expect(JSON.parse(localStorage.getItem(KEY)!)).toEqual({ theme: 'light', sound: false });
});
