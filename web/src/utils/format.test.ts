import { expect, test } from 'vitest';
import { formatClock, formatDistance, timeAgo } from './format';

test('formatDistance', () => {
    expect(formatDistance(847)).toBe('850 m');
    expect(formatDistance(1234)).toBe('1.2 km');
});

test('formatClock pads hours and minutes', () => {
    expect(formatClock({ hour: 9, minute: 5 })).toBe('09:05');
    expect(formatClock({ hour: 23, minute: 59 })).toBe('23:59');
});

test('timeAgo', () => {
    const now = 1_000_000_000;
    expect(timeAgo(now - 30_000, now)).toBe('now');
    expect(timeAgo(now - 4 * 60_000, now)).toBe('4m');
    expect(timeAgo(now - 2 * 3_600_000, now)).toBe('2h');
    expect(timeAgo(now - 3 * 86_400_000, now)).toBe('3d');
});
