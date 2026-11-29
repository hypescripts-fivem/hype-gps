import { beforeEach, expect, test, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { useChannelStore } from './channel';
import { useDeviceStore } from './device';
import { useSettingsStore } from './settings';
import { useToastStore } from './toasts';
import { FetchNUI } from '../utils/nui';
import { playPanicTone } from '../utils/sound';
import { MOCK_CONFIG, MOCK_PLAYER } from '../mock/data';
import type { ChannelState, GpsPlayer } from '../types';

vi.mock('../utils/nui', () => ({ FetchNUI: vi.fn(), isNative: false }));
vi.mock('../utils/sound', () => ({ playPanicTone: vi.fn() }));

const fetchMock = vi.mocked(FetchNUI);

const state = (patch: Partial<ChannelState> = {}): ChannelState => ({
    id: 37,
    jobLocked: false,
    hasPassword: true,
    ownerId: 2,
    members: [
        { id: 2, name: 'Tony', distance: 100, joinedAt: 10 },
        { id: 1, name: 'John Doe', joinedAt: 30 },
        { id: 3, name: 'Jane', distance: 900, joinedAt: 20 },
    ],
    ...patch,
});

function open(player: Partial<GpsPlayer> = {}) {
    useDeviceStore().Open({ player: { ...MOCK_PLAYER, ...player }, config: structuredClone(MOCK_CONFIG) });
}

beforeEach(() => {
    setActivePinia(createPinia());
    fetchMock.mockReset();
    vi.mocked(playPanicTone).mockClear();
    localStorage.clear();
});

test('Join job-locked channel as civilian → job_locked without a request', async () => {
    open({ job: 'unemployed' });
    expect(await useChannelStore().Join(1)).toBe('job_locked');
    expect(fetchMock).not.toHaveBeenCalled();
});

test('Join out of range → out_of_range without a request', async () => {
    open();
    expect(await useChannelStore().Join(1000)).toBe('out_of_range');
    expect(fetchMock).not.toHaveBeenCalled();
});

test('password_required opens password prompt; correct password joins', async () => {
    open();
    const channel = useChannelStore();
    fetchMock.mockResolvedValueOnce({ success: false, error: 'password_required' });
    expect(await channel.Join(37)).toBeNull();
    expect(channel.passwordFor).toBe(37);

    fetchMock.mockResolvedValueOnce({ success: true, data: state() });
    expect(await channel.Join(37, '1234')).toBeNull();
    expect(channel.channel?.id).toBe(37);
    expect(channel.passwordFor).toBeNull();
    expect(fetchMock).toHaveBeenLastCalledWith('channel:join', { id: 37, password: '1234' });
});

test('Join while pending → second call does not send a request', async () => {
    open();
    const channel = useChannelStore();
    let resolve!: (v: { success: boolean; data: ChannelState }) => void;
    fetchMock.mockReturnValueOnce(new Promise((r) => (resolve = r)));
    const first = channel.Join(37);
    await channel.Join(37);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    resolve({ success: true, data: state() });
    await first;
    expect(channel.pending).toBe(false);
});

test('SetChannel(null) while connected resets panic, sheets and shows a toast', () => {
    open();
    const channel = useChannelStore();
    channel.SetChannel(state());
    channel.panicActive = true;
    channel.sheetMemberId = 3;
    channel.SetChannel(null);
    expect(channel.panicActive).toBe(false);
    expect(channel.sheetMemberId).toBeNull();
    expect(useToastStore().items.map((t) => t.text)).toContain('Disconnected from channel');
});

test('SetChannel(null) when not connected shows no toast', () => {
    open();
    useChannelStore().SetChannel(null);
    expect(useToastStore().items).toHaveLength(0);
});

test('ReceivePanic: own panic ignored, same member replaced not stacked', () => {
    open();
    const channel = useChannelStore();
    channel.ReceivePanic({ memberId: 1, name: 'John Doe', channelId: 37, time: 1 });
    expect(channel.alerts).toHaveLength(0);
    channel.ReceivePanic({ memberId: 3, name: 'Jane', channelId: 37, time: 1 });
    channel.ReceivePanic({ memberId: 3, name: 'Jane', channelId: 37, time: 5 });
    expect(channel.alerts).toEqual([{ memberId: 3, name: 'Jane', channelId: 37, time: 5 }]);
    expect(playPanicTone).toHaveBeenCalledTimes(2);
    channel.ClearPanic(3);
    expect(channel.alerts).toHaveLength(0);
});

test('ReceivePanic with sound off does not play tone', () => {
    open();
    useSettingsStore().sound = false;
    useChannelStore().ReceivePanic({ memberId: 3, name: 'Jane', channelId: 37, time: 1 });
    expect(playPanicTone).not.toHaveBeenCalled();
});

test('SetMembers derives panicActive from my own row', () => {
    open();
    const channel = useChannelStore();
    channel.SetChannel(state());
    channel.SetMembers(state().members.map((m) => (m.id === 1 ? { ...m, panic: true } : m)));
    expect(channel.panicActive).toBe(true);
});

test('sortedMembers: panic first, then me, then by joinedAt', () => {
    open();
    const channel = useChannelStore();
    channel.SetChannel(state({ members: [...state().members, { id: 4, name: 'Mike', joinedAt: 5, panic: true }] }));
    expect(channel.sortedMembers.map((m) => m.id)).toEqual([4, 1, 2, 3]);
});

test('isOwner and SetPassword', async () => {
    open();
    const channel = useChannelStore();
    channel.SetChannel(state({ ownerId: 1, hasPassword: false }));
    expect(channel.isOwner).toBe(true);
    fetchMock.mockResolvedValueOnce({ success: true, data: state({ ownerId: 1, hasPassword: true }) });
    expect(await channel.SetPassword('4321')).toBeNull();
    expect(channel.channel?.hasPassword).toBe(true);
});

test('SendPanic sets panicActive; CancelPanic clears it; pending blocks double send', async () => {
    open();
    const channel = useChannelStore();
    channel.SetChannel(state());
    fetchMock.mockResolvedValue({ success: true });
    await Promise.all([channel.SendPanic(), channel.SendPanic()]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(channel.panicActive).toBe(true);
    await channel.CancelPanic();
    expect(channel.panicActive).toBe(false);
});

test('Leave clears the channel', async () => {
    open();
    const channel = useChannelStore();
    channel.SetChannel(state());
    fetchMock.mockResolvedValue({ success: true });
    await channel.Leave();
    expect(channel.channel).toBeNull();
    expect(useToastStore().items).toHaveLength(0);
});

test('Leave failure keeps the channel state', async () => {
    open();
    const channel = useChannelStore();
    channel.SetChannel(state());
    fetchMock.mockResolvedValue({ success: false, error: 'rate_limited' });
    expect(await channel.Leave()).toBe('rate_limited');
    expect(channel.channel).not.toBeNull();
    expect(channel.pending).toBe(false);
});

// --- Final review düzeltmeleri ---
test('Reset closes the owner password sheet (settingPassword)', () => {
    open();
    const channel = useChannelStore();
    channel.SetChannel(state({ ownerId: 1 }));
    channel.settingPassword = true;
    channel.SetChannel(null);
    expect(channel.settingPassword).toBe(false);
});

test('losing ownership closes the owner password sheet', () => {
    open();
    const channel = useChannelStore();
    channel.SetChannel(state({ ownerId: 1 }));
    channel.settingPassword = true;
    channel.SetChannel(state({ ownerId: 2 }));
    expect(channel.settingPassword).toBe(false);
});

test('stale members update without my panic flag does not reset an active panic', async () => {
    open();
    const channel = useChannelStore();
    channel.SetChannel(state());
    fetchMock.mockResolvedValue({ success: true });
    await channel.SendPanic();
    channel.SetMembers(state().members); // panic alanı yok
    expect(channel.panicActive).toBe(true);
    await channel.CancelPanic();
    expect(channel.panicActive).toBe(false);
});

test('leaving or switching channel drops alerts from other channels', () => {
    open();
    const channel = useChannelStore();
    channel.SetChannel(state());
    channel.ReceivePanic({ memberId: 3, name: 'Jane', channelId: 37, time: 1 });
    channel.SetChannel(state({ id: 500, ownerId: 1 }));
    expect(channel.alerts).toHaveLength(0);
    channel.ReceivePanic({ memberId: 4, name: 'Mike', channelId: 500, time: 2 });
    channel.SetChannel(null);
    expect(channel.alerts).toHaveLength(0);
});

test('OpenMemberSheet ignores my own row', () => {
    open();
    const channel = useChannelStore();
    channel.SetChannel(state());
    channel.OpenMemberSheet(1);
    expect(channel.sheetMemberId).toBeNull();
    channel.OpenMemberSheet(3);
    expect(channel.sheetMemberId).toBe(3);
});

test('closing the device clears transient sheets', () => {
    open();
    const channel = useChannelStore();
    channel.SetChannel(state({ ownerId: 1 }));
    channel.sheetMemberId = 3;
    channel.settingPassword = true;
    channel.passwordFor = 99;
    useDeviceStore().Hide();
    expect(channel.sheetMemberId).toBeNull();
    expect(channel.settingPassword).toBe(false);
    expect(channel.passwordFor).toBeNull();
});

test('closed-device card: only a newly received alert shows, and opening clears it', () => {
    vi.useFakeTimers();
    open();
    const device = useDeviceStore();
    const channel = useChannelStore();
    channel.SetChannel(state());
    device.Hide();
    channel.ReceivePanic({ memberId: 3, name: 'Jane', channelId: 37, time: 1 });
    expect(channel.closedCard?.memberId).toBe(3);
    vi.advanceTimersByTime(10_000);
    expect(channel.closedCard).toBeNull();
    channel.ReceivePanic({ memberId: 2, name: 'Tony', channelId: 37, time: 2 });
    channel.ClearPanic(2);
    expect(channel.closedCard).toBeNull(); // A (Jane) geri gelmez
    channel.ReceivePanic({ memberId: 2, name: 'Tony', channelId: 37, time: 3 });
    device.visible = true;
    device.Open({ player: { ...MOCK_PLAYER }, config: structuredClone(MOCK_CONFIG) });
    expect(channel.closedCard).toBeNull();
    vi.useRealTimers();
});
