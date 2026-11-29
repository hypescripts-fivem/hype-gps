import { describe, expect, test } from 'vitest';
import { canTrackPlayers, canUseDevice, channelAccess, findJobChannel, parseChannelInput } from './access';
import type { GpsConfig, GpsPlayer } from '../types';

const cfg: GpsConfig = {
    mode: 'everyone',
    leoJobs: ['police', 'sheriff'],
    jobChannels: [
        { id: 1, label: 'LSPD', jobs: ['police', 'sheriff'] },
        { id: 2, label: 'EMS', jobs: ['ambulance'] },
    ],
    playerTrackerJobs: ['police'],
    channelRange: [1, 999],
    passwordLength: [4, 8],
    maxTrackers: 5,
};

const player = (job: string, onDuty = true): GpsPlayer => ({ id: 1, citizenid: 'X', name: 'Test', job, onDuty });

describe('canUseDevice', () => {
    test('leo mode blocks civilians, allows off-duty police', () => {
        const leo = { ...cfg, mode: 'leo' as const };
        expect(canUseDevice(player('unemployed'), leo)).toBe(false);
        expect(canUseDevice(player('police', false), leo)).toBe(true);
    });

    test('everyone mode allows civilians', () => {
        expect(canUseDevice(player('unemployed'), cfg)).toBe(true);
    });
});

describe('channelAccess', () => {
    test('job channel: wrong job → job_locked', () => {
        expect(channelAccess(1, player('unemployed'), cfg)).toBe('job_locked');
    });

    test('job channel: right job off duty → off_duty', () => {
        expect(channelAccess(1, player('police', false), cfg)).toBe('off_duty');
    });

    test('job channel: right job on duty → ok', () => {
        expect(channelAccess(1, player('sheriff'), cfg)).toBe('ok');
    });

    test('open channel → ok for anyone', () => {
        expect(channelAccess(37, player('unemployed', false), cfg)).toBe('ok');
    });

    test('out of range → out_of_range', () => {
        expect(channelAccess(0, player('police'), cfg)).toBe('out_of_range');
        expect(channelAccess(1000, player('police'), cfg)).toBe('out_of_range');
    });
});

test('findJobChannel returns config entry or undefined', () => {
    expect(findJobChannel(2, cfg)?.label).toBe('EMS');
    expect(findJobChannel(37, cfg)).toBeUndefined();
});

test('person tracker needs job and duty', () => {
    expect(canTrackPlayers(player('police'), cfg)).toBe(true);
    expect(canTrackPlayers(player('police', false), cfg)).toBe(false);
    expect(canTrackPlayers(player('ambulance'), cfg)).toBe(false);
});

test('parseChannelInput', () => {
    expect(parseChannelInput('')).toBeNull();
    expect(parseChannelInput('0')).toBeNull();
    expect(parseChannelInput('000')).toBeNull();
    expect(parseChannelInput('007')).toBe(7);
    expect(parseChannelInput('37')).toBe(37);
});

test('channelDigits follows channelRange max', async () => {
    const { channelDigits } = await import('./access');
    expect(channelDigits(cfg)).toBe(3);
    expect(channelDigits({ ...cfg, channelRange: [1, 9999] })).toBe(4);
});
