/** NUI sözleşmesi tipleri — spec §7.1 ile birebir aynı tutulmalı (Lua da bunlara uyar) */

export type Theme = 'dark' | 'light';

export interface GpsConfig {
    mode: 'everyone' | 'leo';
    leoJobs: string[];
    jobChannels: { id: number; label: string; jobs: string[] }[];
    /** Kişiye takip cihazı takabilen meslekler (varsayılan ['police']) */
    playerTrackerJobs: string[];
    /** Geçerli kanal numarası aralığı (varsayılan [1, 999]) */
    channelRange: [number, number];
    /** Şifre hane aralığı (varsayılan [4, 8]) */
    passwordLength: [number, number];
    maxTrackers: number;
}

export type JobChannel = GpsConfig['jobChannels'][number];

export interface GpsPlayer {
    /** Sunucu id */
    id: number;
    citizenid: string;
    name: string;
    job: string;
    onDuty: boolean;
}

export interface ChannelMember {
    id: number;
    name: string;
    callsign?: string;
    /** Metre; kendi satırımızda yok */
    distance?: number;
    panic?: boolean;
    /** Unix ms — sahiplik devri sırası için */
    joinedAt: number;
}

export interface ChannelState {
    id: number;
    /** Meslek kanalıysa etiketi */
    label?: string;
    jobLocked: boolean;
    hasPassword: boolean;
    /** Meslek kanalında null */
    ownerId: number | null;
    members: ChannelMember[];
}

export interface Tracker {
    id: string;
    type: 'vehicle' | 'player';
    label: string;
    plate?: string;
    model?: string;
    status: 'active' | 'lost' | 'disabled';
    blip: boolean;
    /** Unix ms */
    lastSeen: number;
    distance?: number;
}

export interface PanicAlert {
    memberId: number;
    name: string;
    callsign?: string;
    channelId: number;
    time: number;
}

export interface Settings {
    theme: Theme;
    sound: boolean;
}

export interface GameTime {
    hour: number;
    minute: number;
}

export interface OpenPayload {
    player: GpsPlayer;
    config: GpsConfig;
    channel?: ChannelState | null;
    callsign?: string;
    trackers?: Tracker[];
    settings?: Settings;
    gameTime?: GameTime;
    /** ox_lib lib.getLocales() */
    locale?: Record<string, string>;
}

export interface NuiResponse<T = unknown> {
    success: boolean;
    error?: string;
    data?: T;
}

export interface ScanResult {
    plate: string;
    model: string;
    trackers: { id: string; disabled?: boolean }[];
}

export type ChannelAccess = 'ok' | 'job_locked' | 'off_duty' | 'out_of_range';
