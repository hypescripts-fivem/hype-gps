import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { handleMessage } from './events';
import { useDeviceStore } from '../store/device';
import { useToastStore } from '../store/toasts';
import { MOCK_CONFIG, MOCK_PLAYER } from '../mock/data';

vi.mock('./nui', () => ({ FetchNUI: vi.fn(async () => ({ success: true })), isNative: false }));

beforeEach(() => setActivePinia(createPinia()));
afterEach(() => vi.useRealTimers());

test('nui/open then nui/hide toggles visibility', () => {
    handleMessage('nui/open', { player: { ...MOCK_PLAYER }, config: structuredClone(MOCK_CONFIG) });
    expect(useDeviceStore().visible).toBe(true);
    handleMessage('nui/hide', undefined);
    expect(useDeviceStore().visible).toBe(false);
});

test('nui/player and nui/time update the device', () => {
    handleMessage('nui/open', { player: { ...MOCK_PLAYER }, config: structuredClone(MOCK_CONFIG) });
    handleMessage('nui/player', { onDuty: false });
    handleMessage('nui/time', { hour: 22, minute: 1 });
    expect(useDeviceStore().player?.onDuty).toBe(false);
    expect(useDeviceStore().gameTime).toEqual({ hour: 22, minute: 1 });
});

test('nui/notify pushes a toast that disappears after 3s', () => {
    vi.useFakeTimers();
    handleMessage('nui/notify', { type: 'info', text: 'Hello' });
    expect(useToastStore().items.map((item) => item.text)).toEqual(['Hello']);
    vi.advanceTimersByTime(3000);
    expect(useToastStore().items).toHaveLength(0);
});

test('unknown action is ignored', () => {
    expect(() => handleMessage('nui/whatever', 1)).not.toThrow();
});

test('channel and panic messages reach the channel store', async () => {
    const { useChannelStore } = await import('../store/channel');
    const channelState = { id: 37, jobLocked: false, hasPassword: false, ownerId: 2, members: [{ id: 1, name: 'John Doe', joinedAt: 1 }, { id: 2, name: 'Tony', joinedAt: 0 }] };
    handleMessage('nui/open', { player: { ...MOCK_PLAYER }, config: structuredClone(MOCK_CONFIG), channel: channelState });
    const channel = useChannelStore();
    expect(channel.channel?.id).toBe(37);

    handleMessage('nui/channel:members', [{ id: 1, name: 'John Doe', joinedAt: 1, panic: true }]);
    expect(channel.panicActive).toBe(true);

    handleMessage('nui/panic', { memberId: 2, name: 'Tony', channelId: 37, time: 1 });
    expect(channel.alerts).toHaveLength(1);
    handleMessage('nui/panic:clear', { memberId: 2 });
    expect(channel.alerts).toHaveLength(0);

    handleMessage('nui/channel', null);
    expect(channel.channel).toBeNull();
});

test('nui/open with channel null clears a stale channel', async () => {
    const { useChannelStore } = await import('../store/channel');
    const channelState = { id: 37, jobLocked: false, hasPassword: false, ownerId: 2, members: [{ id: 1, name: 'John Doe', joinedAt: 1 }] };
    handleMessage('nui/open', { player: { ...MOCK_PLAYER }, config: structuredClone(MOCK_CONFIG), channel: channelState });
    expect(useChannelStore().channel?.id).toBe(37);
    handleMessage('nui/open', { player: { ...MOCK_PLAYER }, config: structuredClone(MOCK_CONFIG), channel: null });
    expect(useChannelStore().channel).toBeNull();
});

test('tracker messages reach the trackers store', async () => {
    const { useTrackersStore } = await import('../store/trackers');
    const t = { id: 'a', type: 'vehicle', label: 'A', status: 'active', blip: true, lastSeen: 0 };
    handleMessage('nui/open', { player: { ...MOCK_PLAYER }, config: structuredClone(MOCK_CONFIG), trackers: [t] });
    const trackers = useTrackersStore();
    expect(trackers.list).toHaveLength(1);
    handleMessage('nui/tracker', { ...t, status: 'disabled' });
    expect(trackers.list[0].status).toBe('disabled');
    handleMessage('nui/trackers', []);
    expect(trackers.list).toHaveLength(0);
});
