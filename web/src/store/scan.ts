import { defineStore } from 'pinia';
import { FetchNUI } from '../utils/nui';
import type { ScanResult } from '../types';

/** Tarama animasyonu en az bu kadar sürer (sonuç daha erken gelse bile) */
export const SCAN_MIN_MS = 2000;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const useScanStore = defineStore('scan', {
    state: () => ({
        status: 'idle' as 'idle' | 'scanning' | 'done',
        result: null as ScanResult | null,
        error: null as string | null,
    }),
    actions: {
        async Scan() {
            if (this.status === 'scanning') return;
            this.status = 'scanning';
            this.result = null;
            this.error = null;
            const [response] = await Promise.all([FetchNUI<ScanResult>('scan:vehicle'), wait(SCAN_MIN_MS)]);
            if (response.success && response.data) this.result = response.data;
            else this.error = response.error ?? 'unknown';
            this.status = 'done';
        },
        async Disable(trackerId: string): Promise<string | null> {
            const response = await FetchNUI('scan:disable', { trackerId });
            const found = this.result?.trackers.find((tracker) => tracker.id === trackerId);
            if (response.success && found) found.disabled = true;
            return response.success ? null : (response.error ?? 'unknown');
        },
        Reset() {
            this.status = 'idle';
            this.result = null;
            this.error = null;
        },
    },
});
