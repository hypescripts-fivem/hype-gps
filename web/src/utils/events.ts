import { useDeviceStore } from '../store/device';
import { useToastStore, type ToastType } from '../store/toasts';
import { useChannelStore } from '../store/channel';
import { useTrackersStore } from '../store/trackers';
import { SetLocale } from './locale';
import type { ChannelMember, ChannelState, GameTime, GpsPlayer, OpenPayload, PanicAlert, Tracker } from '../types';

/** Lua → web mesajları (spec §7.2) — tek tablo */
const handlers: Record<string, (payload: any) => void> = {
    'nui/open': (payload: OpenPayload) => useDeviceStore().Open(payload),
    'nui/hide': () => useDeviceStore().Hide(),
    'nui/player': (payload: Partial<GpsPlayer>) => useDeviceStore().SetPlayer(payload ?? {}),
    'nui/time': (payload: GameTime) => useDeviceStore().SetTime(payload),
    'nui/channel': (payload: ChannelState | null) => useChannelStore().SetChannel(payload ?? null),
    'nui/channel:members': (payload: ChannelMember[]) => useChannelStore().SetMembers(payload ?? []),
    'nui/panic': (payload: PanicAlert) => useChannelStore().ReceivePanic(payload),
    'nui/panic:clear': (payload: { memberId: number }) => useChannelStore().ClearPanic(payload.memberId),
    'nui/trackers': (payload: Tracker[]) => useTrackersStore().SetAll(payload ?? []),
    'nui/tracker': (payload: Tracker) => useTrackersStore().Upsert(payload),
    'nui/locale': (payload: Record<string, string>) => SetLocale(payload),
    'nui/notify': (payload: { type: ToastType; text: string }) => useToastStore().Push(payload.type ?? 'info', payload.text),
};

export function handleMessage(action: string, payload: unknown) {
    handlers[action]?.(payload);
}

/** window message dinleyicisi; kaldırıcı döner */
export function messageEvent(): () => void {
    const listener = (event: MessageEvent<{ action?: string; payload?: unknown }>) => {
        if (typeof event.data?.action === 'string') handleMessage(event.data.action, event.data.payload);
    };
    window.addEventListener('message', listener);
    return () => window.removeEventListener('message', listener);
}
