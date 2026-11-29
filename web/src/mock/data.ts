import type { ChannelMember, GpsConfig, GpsPlayer, Tracker } from '../types';

/** Tarayıcı önizlemesi için örnek veriler — oyunda hepsi Lua'dan gelir */

export const MOCK_CONFIG: GpsConfig = {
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

export const MOCK_PLAYER: GpsPlayer = { id: 1, citizenid: 'ABC123', name: 'John Doe', job: 'police', onDuty: true };

export interface MockChannel {
    id: number;
    label?: string;
    jobLocked: boolean;
    password: string | null;
    ownerId: number | null;
    members: ChannelMember[];
}

const minutesAgo = (minutes: number) => Date.now() - minutes * 60_000;

export function seedChannels(): Map<number, MockChannel> {
    return new Map<number, MockChannel>([
        [
            1,
            {
                id: 1,
                label: 'LSPD',
                jobLocked: true,
                password: null,
                ownerId: null,
                members: [
                    { id: 10, name: 'Sarah Miller', distance: 640, joinedAt: minutesAgo(40) },
                    { id: 11, name: 'Mike Torres', distance: 2300, joinedAt: minutesAgo(25) },
                ],
            },
        ],
        [
            37,
            {
                id: 37,
                jobLocked: false,
                password: '1234',
                ownerId: 2,
                members: [
                    { id: 2, name: 'Tony Vance', distance: 120, joinedAt: minutesAgo(30) },
                    { id: 3, name: 'Jane Smith', distance: 1200, joinedAt: minutesAgo(20) },
                    { id: 4, name: 'Mike Ross', distance: 3400, joinedAt: minutesAgo(10) },
                ],
            },
        ],
    ]);
}

export function seedTrackers(): Tracker[] {
    return [
        { id: 'trk-1', type: 'vehicle', label: '46EEK572 · Sultan', plate: '46EEK572', model: 'Sultan', status: 'active', blip: true, lastSeen: Date.now(), distance: 820 },
        { id: 'trk-2', type: 'vehicle', label: '12ABC345 · Buffalo', plate: '12ABC345', model: 'Buffalo', status: 'lost', blip: false, lastSeen: minutesAgo(14) },
        { id: 'trk-3', type: 'player', label: 'Carlos Reyes', status: 'active', blip: true, lastSeen: Date.now(), distance: 2100 },
    ];
}

export const MOCK_MODELS = ['Sultan', 'Buffalo', 'Kuruma', 'Elegy', 'Baller', 'Granger', 'Oracle'];
export const MOCK_NAMES = ['Carlos Reyes', 'Lamar Davis', 'Nina Park', 'Victor Cruz', 'Ella Brooks'];
