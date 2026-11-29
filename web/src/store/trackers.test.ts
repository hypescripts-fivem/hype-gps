import { beforeEach, expect, test, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { INSTALL_CANCELLED, useTrackersStore } from './trackers';
import { useDeviceStore } from './device';
import { FetchNUI } from '../utils/nui';
import { MOCK_CONFIG, MOCK_PLAYER, seedTrackers } from '../mock/data';
import type { Tracker } from '../types';

vi.mock('../utils/nui', () => ({ FetchNUI: vi.fn(), isNative: false }));
const fetchMock = vi.mocked(FetchNUI);

const tracker = (id: string, status: Tracker['status'] = 'active'): Tracker => ({ id, type: 'vehicle', label: id, status, blip: true, lastSeen: 0 });

beforeEach(() => {
    setActivePinia(createPinia());
    fetchMock.mockReset();
    useDeviceStore().Open({ player: { ...MOCK_PLAYER }, config: { ...structuredClone(MOCK_CONFIG), maxTrackers: 3 } });
});

test('atLimit counts active and lost trackers only', () => {
    const trackers = useTrackersStore();
    trackers.SetAll([tracker('a'), tracker('b', 'lost'), tracker('c', 'disabled')]);
    expect(trackers.atLimit).toBe(false);
    trackers.Upsert(tracker('d'));
    expect(trackers.atLimit).toBe(true);
});

test('Install while pending → single request; result is added', async () => {
    const trackers = useTrackersStore();
    fetchMock.mockResolvedValue({ success: true, data: tracker('new') });
    const results = await Promise.all([trackers.Install('vehicle'), trackers.Install('vehicle')]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(results[0]).toBeNull();
    expect(trackers.list.map((t) => t.id)).toEqual(['new']);
});

test('Install returns error code', async () => {
    fetchMock.mockResolvedValue({ success: false, error: 'no_target' });
    expect(await useTrackersStore().Install('player')).toBe('no_target');
});

test('Rename: blank rejected without request; long label trimmed to 24', async () => {
    const trackers = useTrackersStore();
    trackers.SetAll([tracker('a')]);
    expect(await trackers.Rename('a', '   ')).toBe('invalid_label');
    expect(fetchMock).not.toHaveBeenCalled();

    fetchMock.mockResolvedValue({ success: true });
    expect(await trackers.Rename('a', '  ' + 'x'.repeat(30) + '  ')).toBeNull();
    expect(fetchMock).toHaveBeenCalledWith('trackers:rename', { id: 'a', label: 'x'.repeat(24) });
    expect(trackers.list[0].label).toBe('x'.repeat(24));
});

test('ToggleBlip failure reverts the blip', async () => {
    const trackers = useTrackersStore();
    trackers.SetAll([tracker('a')]);
    fetchMock.mockResolvedValue({ success: false, error: 'not_found' });
    expect(await trackers.ToggleBlip('a')).toBe('not_found');
    expect(trackers.list[0].blip).toBe(true);
});

test('Remove deletes on success', async () => {
    const trackers = useTrackersStore();
    trackers.SetAll(seedTrackers());
    fetchMock.mockResolvedValue({ success: true });
    await trackers.Remove('trk-1');
    expect(trackers.list.some((t) => t.id === 'trk-1')).toBe(false);
});

test('Install cancelled (success false, no error) → CANCELLED sentinel, screen stays silent', async () => {
    const trackers = useTrackersStore();
    fetchMock.mockResolvedValue({ success: false });
    expect(await trackers.Install('vehicle')).toBe(INSTALL_CANCELLED);
    expect(trackers.list).toEqual([]);
});
