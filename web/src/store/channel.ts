import { defineStore } from 'pinia';
import { FetchNUI } from '../utils/nui';
import { playPanicTone } from '../utils/sound';
import { t } from '../utils/locale';
import { channelAccess } from '../logic/access';
import { useDeviceStore } from './device';
import { useSettingsStore } from './settings';
import { useToastStore } from './toasts';
import type { ChannelMember, ChannelState, PanicAlert } from '../types';

/** Cihaz kapalıyken gelen panik kartı ne kadar görünsün */
export const CLOSED_CARD_MS = 10_000;
let cardTimer: ReturnType<typeof setTimeout> | undefined;

export const useChannelStore = defineStore('channel', {
    state: () => ({
        channel: null as ChannelState | null,
        /** Bir istek sürerken ikinci istek gitmesin */
        pending: false,
        /** Şifre ekranı açık olan kanal */
        passwordFor: null as number | null,
        panicActive: false,
        alerts: [] as PanicAlert[],
        /** Açık üye alt menüsü */
        sheetMemberId: null as number | null,
        /** Sahibin şifre koy/değiştir paneli açık mı */
        settingPassword: false,
        /** Cihaz kapalıyken gelen paniğin köşe kartı (süre dolunca null) */
        closedCard: null as PanicAlert | null,
    }),
    getters: {
        me(state): ChannelMember | undefined {
            const id = useDeviceStore().player?.id;
            return state.channel?.members.find((member) => member.id === id);
        },
        isOwner(state): boolean {
            const id = useDeviceStore().player?.id;
            return !!state.channel && id !== undefined && state.channel.ownerId === id;
        },
        /** Sıra: panikteki üyeler → kendimiz → diğerleri joinedAt artan */
        sortedMembers(state): ChannelMember[] {
            const myId = useDeviceStore().player?.id;
            const rank = (member: ChannelMember) => (member.panic ? 0 : member.id === myId ? 1 : 2);
            return [...(state.channel?.members ?? [])].sort((a, b) => rank(a) - rank(b) || a.joinedAt - b.joinedAt);
        },
    },
    actions: {
        /** Hata kodu döner (UI toast / sarsma için); şifre gerekiyorsa şifre ekranını açar ve null döner */
        async Join(id: number, password?: string): Promise<string | null> {
            if (this.pending) return null;
            const device = useDeviceStore();
            if (!device.player || !device.config) return 'access_denied';

            const access = channelAccess(id, device.player, device.config);
            if (access !== 'ok') return access;

            this.pending = true;
            try {
                const response = await FetchNUI<ChannelState>('channel:join', password ? { id, password } : { id });
                if (response.success && response.data) {
                    this.ApplyChannel(response.data);
                    this.passwordFor = null;
                    return null;
                }
                if (response.error === 'password_required') {
                    this.passwordFor = id;
                    return null;
                }
                return response.error ?? 'unknown';
            } finally {
                this.pending = false;
            }
        },
        /** Hata kodu döner; kanal durumu yalnızca başarılı yanıtta sıfırlanır */
        async Leave(): Promise<string | null> {
            if (this.pending) return null;
            this.pending = true;
            try {
                const response = await FetchNUI('channel:leave');
                if (!response.success) return response.error ?? 'unknown';
                this.Reset();
                return null;
            } finally {
                this.pending = false;
            }
        },
        async SetPassword(password: string | null): Promise<string | null> {
            const response = await FetchNUI<ChannelState>('channel:setPassword', { password });
            if (response.success && response.data) this.channel = response.data;
            return response.success ? null : (response.error ?? 'unknown');
        },
        async Kick(memberId: number): Promise<string | null> {
            const response = await FetchNUI<ChannelState>('channel:kick', { memberId });
            if (response.success && response.data) this.channel = response.data;
            this.sheetMemberId = null;
            return response.success ? null : (response.error ?? 'unknown');
        },
        async Waypoint(memberId: number): Promise<string | null> {
            const response = await FetchNUI('member:waypoint', { memberId });
            return response.success ? null : (response.error ?? 'unknown');
        },
        async SendPanic(): Promise<string | null> {
            return this.TogglePanic(true);
        },
        async CancelPanic(): Promise<string | null> {
            return this.TogglePanic(false);
        },
        async TogglePanic(active: boolean): Promise<string | null> {
            if (this.pending) return null;
            this.pending = true;
            try {
                const response = await FetchNUI(active ? 'panic:send' : 'panic:cancel');
                if (response.success) this.panicActive = active;
                return response.success ? null : (response.error ?? 'unknown');
            } finally {
                this.pending = false;
            }
        },
        /** Lua kanal durumunu değiştirdi; null = kanaldan çıkarıldık (atıldık / mesai bitti) */
        SetChannel(state: ChannelState | null) {
            const wasConnected = !!this.channel;
            if (state) return this.ApplyChannel(state);
            this.Reset();
            if (wasConnected) useToastStore().Push('info', t('toast_disconnected'));
        },
        /**
         * Kanal durumunu uygula. Kanal değiştiyse eski kanalın panikleri ve alt panelleri temizlenir.
         * Kendi paniğimiz: üye güncellemeleri sadece true yapabilir; false'a yalnızca panic:cancel / kanal değişimi döndürür
         * (Lua'nın panic:send'den önce hazırladığı eski bir üye listesi aktif paniği sıfırlamasın).
         */
        ApplyChannel(state: ChannelState) {
            const changed = this.channel?.id !== state.id;
            this.channel = state;
            if (changed) {
                this.panicActive = false;
                this.sheetMemberId = null;
                this.alerts = this.alerts.filter((item) => item.channelId === state.id);
                if (this.closedCard && this.closedCard.channelId !== state.id) this.closedCard = null;
            }
            if (this.me?.panic) this.panicActive = true;
            if (!this.isOwner) this.settingPassword = false;
        },
        SetMembers(members: ChannelMember[]) {
            if (!this.channel) return;
            this.channel.members = members;
            if (this.me?.panic) this.panicActive = true;
        },
        OpenMemberSheet(memberId: number) {
            // Kendi satırımızın menüsü yok
            if (memberId === useDeviceStore().player?.id) return;
            this.sheetMemberId = memberId;
        },
        ReceivePanic(alert: PanicAlert) {
            if (alert.memberId === useDeviceStore().player?.id) return;
            this.alerts = [alert, ...this.alerts.filter((item) => item.memberId !== alert.memberId)];
            if (useSettingsStore().sound) playPanicTone();
            // Sadece yeni gelen alarm köşe kartı açar; süre dolunca kart kapanır (alarm banner'da kalır)
            if (!useDeviceStore().visible) {
                this.closedCard = alert;
                clearTimeout(cardTimer);
                cardTimer = setTimeout(() => {
                    if (this.closedCard?.memberId === alert.memberId && this.closedCard.time === alert.time) this.closedCard = null;
                }, CLOSED_CARD_MS);
            }
        },
        ClearPanic(memberId: number) {
            this.alerts = this.alerts.filter((item) => item.memberId !== memberId);
            if (this.closedCard?.memberId === memberId) this.closedCard = null;
        },
        /** Cihaz kapanırken/açılırken geçici panelleri kapat */
        ClearTransient() {
            this.sheetMemberId = null;
            this.passwordFor = null;
            this.settingPassword = false;
        },
        ClosePasswordPrompt() {
            this.passwordFor = null;
        },
        Reset() {
            this.channel = null;
            this.panicActive = false;
            this.ClearTransient();
            this.alerts = [];
            this.closedCard = null;
        },
    },
});
