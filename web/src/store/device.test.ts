import { beforeEach, expect, test, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { useDeviceStore } from './device';
import { MOCK_CONFIG, MOCK_PLAYER } from '../mock/data';
import type { OpenPayload } from '../types';

vi.mock('../utils/nui', () => ({ FetchNUI: vi.fn(async () => ({ success: true })), isNative: false }));

const payload = (patch: Partial<OpenPayload> = {}): OpenPayload => ({ player: { ...MOCK_PLAYER }, config: structuredClone(MOCK_CONFIG), ...patch });

beforeEach(() => setActivePinia(createPinia()));

test('canUse: leo mode blocks civilians but not off-duty police', () => {
    const device = useDeviceStore();
    device.Open(payload({ config: { ...MOCK_CONFIG, mode: 'leo' }, player: { ...MOCK_PLAYER, job: 'unemployed' } }));
    expect(device.canUse).toBe(false);
    device.SetPlayer({ job: 'police', onDuty: false });
    expect(device.canUse).toBe(true);
});

test('SetPlayer off duty disables person trackers', () => {
    const device = useDeviceStore();
    device.Open(payload());
    expect(device.canTrackPlayers).toBe(true);
    device.SetPlayer({ onDuty: false });
    expect(device.canTrackPlayers).toBe(false);
});

test('Open shows device and stores game time; Hide hides it', () => {
    const device = useDeviceStore();
    device.Open(payload({ gameTime: { hour: 8, minute: 30 } }));
    expect(device.visible).toBe(true);
    expect(device.gameTime).toEqual({ hour: 8, minute: 30 });
    device.Hide();
    expect(device.visible).toBe(false);
});
