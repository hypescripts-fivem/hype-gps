import type { GameTime } from '../types';

const pad = (value: number) => String(Math.trunc(Math.abs(value))).padStart(2, '0');

/** Oyun birimi (metre) -> "850 m" / "1.2 km" */
export function formatDistance(meters: number): string {
    return meters < 1000 ? `${Math.round(meters / 10) * 10} m` : `${(meters / 1000).toFixed(1)} km`;
}

/** Unix ms -> "now", "4m", "2h", "3d" */
export function timeAgo(time: number, now = Date.now()): string {
    const minutes = Math.floor((now - time) / 60_000);
    if (minutes < 1) return 'now';
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h`;
    return `${Math.floor(hours / 24)}d`;
}

/** { hour: 9, minute: 5 } -> "09:05" */
export const formatClock = (time: GameTime): string => `${pad(time.hour)}:${pad(time.minute)}`;
