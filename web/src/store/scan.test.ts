import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { useScanStore } from './scan';
import { FetchNUI } from '../utils/nui';

vi.mock('../utils/nui', () => ({ FetchNUI: vi.fn(), isNative: false }));
const fetchMock = vi.mocked(FetchNUI);

beforeEach(() => {
    setActivePinia(createPinia());
    fetchMock.mockReset();
    vi.useFakeTimers();
});
afterEach(() => vi.useRealTimers());

test('Scan lasts at least 2000ms and stores the result', async () => {
    const scan = useScanStore();
    fetchMock.mockResolvedValue({ success: true, data: { plate: 'AB', model: 'Sultan', trackers: [{ id: 't1' }] } });
    const done = scan.Scan();
    await vi.advanceTimersByTimeAsync(1999);
    expect(scan.status).toBe('scanning');
    await vi.advanceTimersByTimeAsync(1);
    await done;
    expect(scan.status).toBe('done');
    expect(scan.result?.trackers).toHaveLength(1);
});

test('Scan while scanning sends no second request; error is stored', async () => {
    const scan = useScanStore();
    fetchMock.mockResolvedValue({ success: false, error: 'no_vehicle' });
    const done = scan.Scan();
    scan.Scan();
    await vi.advanceTimersByTimeAsync(2000);
    await done;
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(scan.error).toBe('no_vehicle');
    expect(scan.result).toBeNull();
});

test('Disable marks the found tracker disabled', async () => {
    const scan = useScanStore();
    scan.result = { plate: 'AB', model: 'Sultan', trackers: [{ id: 't1' }] };
    scan.status = 'done';
    fetchMock.mockResolvedValue({ success: true });
    expect(await scan.Disable('t1')).toBeNull();
    expect(fetchMock).toHaveBeenCalledWith('scan:disable', { trackerId: 't1' });
    expect(scan.result.trackers[0].disabled).toBe(true);
});
