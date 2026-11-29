import type { ChannelAccess, GpsConfig, GpsPlayer, JobChannel } from '../types';

/**
 * Erişim kuralları — sadece arayüz içindir, asıl kontrolü Lua da yapar.
 * mode 'leo' cihazı açma iznine sadece meslek adıyla bakar (mesai dışı polis de açabilir).
 */
export function canUseDevice(player: GpsPlayer, config: GpsConfig): boolean {
    return config.mode === 'everyone' || config.leoJobs.includes(player.job);
}

export function findJobChannel(id: number, config: GpsConfig): JobChannel | undefined {
    return config.jobChannels.find((channel) => channel.id === id);
}

/** Sıra: aralık → meslek kanalı değilse ok → meslek uymuyorsa job_locked → mesai dışıysa off_duty */
export function channelAccess(id: number, player: GpsPlayer, config: GpsConfig): ChannelAccess {
    const [min, max] = config.channelRange;
    if (!Number.isInteger(id) || id < min || id > max) return 'out_of_range';

    const jobChannel = findJobChannel(id, config);
    if (!jobChannel) return 'ok';
    if (!jobChannel.jobs.includes(player.job)) return 'job_locked';
    if (!player.onDuty) return 'off_duty';
    return 'ok';
}

/** Kişiye takip cihazı: meslek listede olmalı ve mesaide olmalı */
export function canTrackPlayers(player: GpsPlayer, config: GpsConfig): boolean {
    return config.playerTrackerJobs.includes(player.job) && player.onDuty;
}

/** Tuş takımının alacağı hane sayısı: aralığın üst sınırına göre (999 → 3, 9999 → 4) */
export function channelDigits(config: GpsConfig): number {
    return String(config.channelRange[1]).length;
}

/** Tuş takımı girdisi -> kanal numarası ('007' -> 7, '' / '0' -> null) */
export function parseChannelInput(digits: string): number | null {
    const value = Number.parseInt(digits, 10);
    return Number.isFinite(value) && value > 0 ? value : null;
}
