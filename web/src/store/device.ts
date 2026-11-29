import { defineStore } from 'pinia';
import { FetchNUI } from '../utils/nui';
import { canTrackPlayers, canUseDevice } from '../logic/access';
import { useSettingsStore } from './settings';
import { useChannelStore } from './channel';
import { useTrackersStore } from './trackers';
import { SetLocale } from '../utils/locale';
import type { GameTime, GpsConfig, GpsPlayer, OpenPayload } from '../types';

export type TabId = 'channel' | 'trackers' | 'scan' | 'settings';

export const useDeviceStore = defineStore('device', {
    state: () => ({
        visible: false,
        player: null as GpsPlayer | null,
        config: null as GpsConfig | null,
        gameTime: null as GameTime | null,
        callsign: '',
        tab: 'channel' as TabId,
    }),
    getters: {
        canUse: (state) => !!state.player && !!state.config && canUseDevice(state.player, state.config),
        canTrackPlayers: (state) => !!state.player && !!state.config && canTrackPlayers(state.player, state.config),
    },
    actions: {
        Open(payload: OpenPayload) {
            const channel = useChannelStore();
            channel.ClearTransient();
            channel.closedCard = null;
            if (payload.locale) SetLocale(payload.locale);
            this.player = { ...payload.player };
            this.config = payload.config;
            if (payload.gameTime) this.gameTime = payload.gameTime;
            this.callsign = payload.callsign ?? '';
            useSettingsStore().Load(payload.settings);
            if (payload.channel !== undefined) channel.SetChannel(payload.channel);
            if (payload.trackers) useTrackersStore().SetAll(payload.trackers);
            this.visible = true;
        },
        Hide() {
            this.visible = false;
            useChannelStore().ClearTransient();
        },
        /** Sadece tarayıcı önizlemesi: Lua olmadan yeniden aç */
        Show() {
            this.visible = true;
            useChannelStore().closedCard = null;
        },
        /** Kullanıcı kapattı (ESC / buton): Lua'ya bildir, odağı o bırakır */
        Close() {
            this.Hide();
            FetchNUI('close');
        },
        SetPlayer(patch: Partial<GpsPlayer>) {
            if (this.player) this.player = { ...this.player, ...patch };
        },
        async SetCallsign(callsign: string): Promise<boolean> {
            const response = await FetchNUI<string>('callsign:set', { callsign });
            if (response.success) this.callsign = response.data ?? callsign;
            return response.success;
        },
        SetTime(time: GameTime) {
            this.gameTime = time;
        },
        SetTab(tab: TabId) {
            this.tab = tab;
        },
    },
});
