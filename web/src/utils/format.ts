import type { GameTime } from '../types';
import { t } from './locale';

const pad = (value: number) => String(Math.trunc(Math.abs(value))).padStart(2, '0');

/** Oyun birimi (metre) -> "850 m" / "1.2 km" */
export function formatDistance(meters: number): string {
    return meters < 1000 ? t('distance_meters', Math.round(meters / 10) * 10) : t('distance_kilometers', (meters / 1000).toFixed(1));
}

/** Unix ms -> "now", "4m", "2h", "3d" */
export function timeAgo(time: number, now = Date.now()): string {
    const minutes = Math.floor((now - time) / 60_000);
    if (minutes < 1) return t('time_now');
    if (minutes < 60) return t('time_minutes', minutes);
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return t('time_hours', hours);
    return t('time_days', Math.floor(hours / 24));
}

/** { hour: 9, minute: 5 } -> "09:05" */
export const formatClock = (time: GameTime): string => `${pad(time.hour)}:${pad(time.minute)}`;
