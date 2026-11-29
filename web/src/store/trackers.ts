import { defineStore } from 'pinia';
import { FetchNUI } from '../utils/nui';
import { useDeviceStore } from './device';
import type { Tracker } from '../types';

export const MAX_LABEL = 24;
/** Oyuncu progress bar'ı iptal etti: hata kodu yok, toast gösterilmez */
export const INSTALL_CANCELLED = 'cancelled';

const errorOf = (response: { success: boolean; error?: string }) => (response.success ? null : (response.error ?? 'unknown'));

/** Kullanıcının taktığı takip cihazları — sadece takan kişi görür */
export const useTrackersStore = defineStore('trackers', {
    state: () => ({
        list: [] as Tracker[],
        pending: false,
    }),
    getters: {
        atLimit(state): boolean {
            const max = useDeviceStore().config?.maxTrackers ?? Infinity;
            return state.list.filter((tracker) => tracker.status !== 'disabled').length >= max;
        },
    },
    actions: {
        SetAll(list: Tracker[]) {
            this.list = list;
        },
        Upsert(tracker: Tracker) {
            const index = this.list.findIndex((item) => item.id === tracker.id);
            if (index === -1) this.list.push(tracker);
            else this.list[index] = tracker;
        },
        find(id: string) {
            return this.list.find((tracker) => tracker.id === id);
        },
        async Install(type: Tracker['type']): Promise<string | null> {
            if (this.pending) return INSTALL_CANCELLED;
            this.pending = true;
            try {
                const response = await FetchNUI<Tracker>('trackers:install', { type });
                if (response.success && response.data) this.Upsert(response.data);
                if (!response.success && !response.error) return INSTALL_CANCELLED;
                return errorOf(response);
            } finally {
                this.pending = false;
            }
        },
        /** İyimser günceller, hata olursa geri alır */
        async ToggleBlip(id: string): Promise<string | null> {
            const tracker = this.find(id);
            if (!tracker) return 'not_found';
            const visible = !tracker.blip;
            tracker.blip = visible;
            const response = await FetchNUI('trackers:toggleBlip', { id, visible });
            if (!response.success) tracker.blip = !visible;
            return errorOf(response);
        },
        async Waypoint(id: string): Promise<string | null> {
            return errorOf(await FetchNUI('trackers:waypoint', { id }));
        },
        async Rename(id: string, label: string): Promise<string | null> {
            const clean = label.trim().slice(0, MAX_LABEL);
            if (!clean) return 'invalid_label';
            const response = await FetchNUI('trackers:rename', { id, label: clean });
            const tracker = this.find(id);
            if (response.success && tracker) tracker.label = clean;
            return errorOf(response);
        },
        async Remove(id: string): Promise<string | null> {
            const response = await FetchNUI('trackers:remove', { id });
            if (response.success) this.list = this.list.filter((tracker) => tracker.id !== id);
            return errorOf(response);
        },
    },
});
