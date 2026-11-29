import { canTrackPlayers, channelAccess, findJobChannel } from '../logic/access';
import type { ChannelMember, ChannelState, GpsPlayer, NuiResponse, OpenPayload, ScanResult, Tracker } from '../types';
import { MOCK_CONFIG, MOCK_MODELS, MOCK_NAMES, MOCK_PLAYER, seedChannels, seedTrackers, type MockChannel } from './data';

/**
 * Lua'yı taklit eden sahte sunucu (sadece tarayıcı önizlemesi).
 * Callback'lere spec §7.3'e göre cevap verir, Lua'nın göndereceği mesajları (§7.2) emit ile yayar.
 */

type Emit = (action: string, payload: unknown) => void;

interface Options {
    emit: Emit;
    random?: () => number;
}

const ok = <T>(data?: T): NuiResponse<T> => ({ success: true, data });
const fail = (error: string): NuiResponse<never> => ({ success: false, error });

export function createMockServer({ emit, random = Math.random }: Options) {
    const config = structuredClone(MOCK_CONFIG);
    const player: GpsPlayer = { ...MOCK_PLAYER };
    const channels = seedChannels();
    let trackers = seedTrackers();
    let currentId: number | null = null;
    let callsign = '';
    /** Yakındaki araçtaki kendi cihazımız (önizlemede "Plant tracker" ile) */
    let plantedId: string | null = null;
    let nextTrackerId = 100;

    const pick = <T>(list: T[]) => list[Math.floor(random() * list.length) % list.length];
    const plate = () =>
        Array.from({ length: 8 }, (_, i) => (i === 2 || i === 3 || i === 4 ? 'ABCDEFGHJKLMNPRSTUVWXYZ'[Math.floor(random() * 23) % 23] : Math.floor(random() * 10) % 10)).join('');

    function channelState(id: number): ChannelState | null {
        const channel = channels.get(id);
        if (!channel) return null;
        return {
            id: channel.id,
            label: channel.label,
            jobLocked: channel.jobLocked,
            hasPassword: !!channel.password,
            ownerId: channel.ownerId,
            members: channel.members.map((member) => ({ ...member })),
        };
    }

    const current = () => (currentId === null ? undefined : channels.get(currentId));
    const me = () => current()?.members.find((member) => member.id === player.id);

    function broadcastMembers() {
        const channel = current();
        if (channel) emit('nui/channel:members', channelState(channel.id)!.members);
    }

    /** Üye çıkar; sahip çıktıysa sahiplik en eski üyeye geçer; kanal boşalırsa silinir (şifre de gider) */
    function removeMember(channel: MockChannel, memberId: number) {
        channel.members = channel.members.filter((member) => member.id !== memberId);
        if (!channel.jobLocked && channel.ownerId === memberId) {
            const earliest = [...channel.members].sort((a, b) => a.joinedAt - b.joinedAt)[0];
            channel.ownerId = earliest?.id ?? null;
        }
        if (channel.members.length === 0) channels.delete(channel.id);
    }

    function leave() {
        const channel = current();
        if (channel) removeMember(channel, player.id);
        currentId = null;
    }

    function join(id: number, password?: string): NuiResponse<ChannelState> {
        const access = channelAccess(id, player, config);
        if (access !== 'ok') return fail(access);

        let channel = channels.get(id);
        if (channel?.password) {
            if (!password) return fail('password_required');
            if (password !== channel.password) return fail('wrong_password');
        }

        if (currentId === id) return ok(channelState(id)!);
        leave();

        if (!channel) {
            const jobChannel = findJobChannel(id, config);
            channel = { id, label: jobChannel?.label, jobLocked: !!jobChannel, password: null, ownerId: jobChannel ? null : player.id, members: [] };
            channels.set(id, channel);
        }
        channel.members.push({ id: player.id, name: player.name, callsign, joinedAt: Date.now() });
        currentId = id;
        return ok(channelState(id)!);
    }

    function ownerOnly(): MockChannel | NuiResponse<never> {
        const channel = current();
        if (!channel) return fail('no_channel');
        if (channel.ownerId !== player.id) return fail('not_owner');
        return channel;
    }

    const activeCount = () => trackers.filter((tracker) => tracker.status !== 'disabled').length;
    const findTracker = (id: string) => trackers.find((tracker) => tracker.id === id);

    function install(type: Tracker['type']): NuiResponse<Tracker> {
        if (type === 'player' && !canTrackPlayers(player, config)) {
            return fail(config.playerTrackerJobs.includes(player.job) ? 'off_duty' : 'not_allowed');
        }
        if (activeCount() >= config.maxTrackers) return fail('limit');
        if (random() < 0.2) return fail('no_target');

        const id = `trk-${nextTrackerId++}`;
        const base = { id, status: 'active' as const, blip: true, lastSeen: Date.now(), distance: 5 };
        let tracker: Tracker;
        if (type === 'vehicle') {
            const vehiclePlate = plate();
            const model = pick(MOCK_MODELS);
            tracker = { ...base, type, label: `${vehiclePlate} · ${model}`, plate: vehiclePlate, model };
        } else {
            tracker = { ...base, type, label: pick(MOCK_NAMES) };
        }
        trackers.push(tracker);
        return ok(tracker);
    }

    function scan(): NuiResponse<ScanResult> {
        const planted = plantedId ? findTracker(plantedId) : undefined;
        if (planted && planted.status !== 'disabled') {
            return ok({ plate: planted.plate ?? plate(), model: planted.model ?? pick(MOCK_MODELS), trackers: [{ id: planted.id }] });
        }
        const roll = random();
        if (roll < 1 / 3) return fail('no_vehicle');
        const result: ScanResult = { plate: plate(), model: pick(MOCK_MODELS), trackers: [] };
        if (roll >= 2 / 3) result.trackers.push({ id: `foreign-${nextTrackerId++}` });
        return ok(result);
    }

    function updateTracker(id: string, patch: Partial<Tracker>): NuiResponse<never> | NuiResponse<undefined> {
        const tracker = findTracker(id);
        if (!tracker) return fail('not_found');
        Object.assign(tracker, patch);
        return ok();
    }

    async function handle(event: string, data: any = {}): Promise<NuiResponse<any>> {
        switch (event) {
            case 'close':
                emit('nui/hide', undefined);
                return ok();
            case 'channel:join':
                return join(Number(data.id), data.password || undefined);
            case 'channel:leave':
                leave();
                return ok();
            case 'channel:setPassword': {
                const channel = ownerOnly();
                if (!('members' in channel)) return channel;
                const password: string | null = data.password ?? null;
                const [min, max] = config.passwordLength;
                if (password !== null && (!/^\d+$/.test(password) || password.length < min || password.length > max)) return fail('invalid_password');
                channel.password = password;
                return ok(channelState(channel.id)!);
            }
            case 'channel:kick': {
                const channel = ownerOnly();
                if (!('members' in channel)) return channel;
                if (data.memberId === player.id || !channel.members.some((member) => member.id === data.memberId)) return fail('not_found');
                removeMember(channel, data.memberId);
                return ok(channelState(channel.id)!);
            }
            case 'member:waypoint':
                return current()?.members.some((member) => member.id === data.memberId) ? ok() : fail('not_found');
            case 'panic:send':
            case 'panic:cancel': {
                const self = me();
                if (!self) return fail('no_channel');
                self.panic = event === 'panic:send';
                broadcastMembers();
                return ok();
            }
            case 'trackers:install':
                return install(data.type);
            case 'trackers:toggleBlip':
                return updateTracker(data.id, { blip: !!data.visible });
            case 'trackers:waypoint': {
                const tracker = findTracker(data.id);
                if (!tracker) return fail('not_found');
                return tracker.status === 'active' ? ok() : fail('no_signal');
            }
            case 'trackers:rename':
                return updateTracker(data.id, { label: String(data.label).slice(0, 24) });
            case 'trackers:remove':
                if (!findTracker(data.id)) return fail('not_found');
                trackers = trackers.filter((tracker) => tracker.id !== data.id);
                return ok();
            case 'scan:vehicle':
                return scan();
            case 'scan:disable': {
                const id: string = data.trackerId;
                if (id.startsWith('foreign-')) return ok();
                const tracker = findTracker(id);
                if (!tracker) return fail('not_found');
                tracker.status = 'disabled';
                tracker.blip = false;
                emit('nui/tracker', { ...tracker });
                return ok();
            }
            case 'callsign:set': {
                callsign = String(data.callsign ?? '').replace(/[^\w\s-]/g, '').trim().slice(0, 10);
                const mine = me();
                if (mine) {
                    mine.callsign = callsign;
                    emit('nui/channel', channelState(currentId!));
                }
                return ok(callsign);
            }
            case 'settings:save':
                return ok();
            default:
                return fail('not_found');
        }
    }

    /** Önizleme: üyelerin mesafesi oynar, bağlıyken 20 sn sonra bir kez başka üyeden panik gelir */
    function startSimulation(): () => void {
        let connectedFor = 0;
        let panicSent = false;
        const interval = setInterval(() => {
            const channel = current();
            if (!channel) return;
            for (const member of channel.members) {
                if (member.distance !== undefined) member.distance = Math.max(20, member.distance * (1 + (random() - 0.5) * 0.3));
            }
            connectedFor += 3000;
            const other = channel.members.find((member) => member.id !== player.id);
            if (!panicSent && connectedFor >= 20_000 && other) {
                panicSent = true;
                other.panic = true;
                emit('nui/panic', { memberId: other.id, name: other.name, channelId: channel.id, time: Date.now() });
                setTimeout(() => {
                    other.panic = false;
                    emit('nui/panic:clear', { memberId: other.id });
                    broadcastMembers();
                }, 15_000);
            }
            broadcastMembers();
        }, 3000);
        return () => clearInterval(interval);
    }

    return {
        handle,
        channelState,
        setPlayer(patch: Partial<GpsPlayer>) {
            Object.assign(player, patch);
            // Meslek kanalındayken erişim kalkarsa Lua bizi kanaldan çıkarır
            if (currentId !== null && channelAccess(currentId, player, config) !== 'ok') {
                leave();
                emit('nui/channel', null);
            }
        },
        /** Test/önizleme: kanala başka bir oyuncu ekle */
        addMember(id: number, member: ChannelMember) {
            channels.get(id)?.members.push(member);
        },
        /** Önizleme: yakındaki araçta bizim taktığımız bir cihaz varmış gibi yapar */
        plantVehicleTracker() {
            const vehiclePlate = plate();
            const model = pick(MOCK_MODELS);
            const tracker: Tracker = { id: `trk-${nextTrackerId++}`, type: 'vehicle', label: `${vehiclePlate} · ${model}`, plate: vehiclePlate, model, status: 'active', blip: true, lastSeen: Date.now(), distance: 4 };
            trackers.push(tracker);
            plantedId = tracker.id;
            emit('nui/tracker', { ...tracker });
        },
        openPayload(): OpenPayload {
            const now = new Date();
            return {
                player: { ...player },
                config: structuredClone(config),
                channel: currentId === null ? null : channelState(currentId),
                callsign,
                trackers: trackers.map((tracker) => ({ ...tracker })),
                gameTime: { hour: now.getHours(), minute: now.getMinutes() },
            };
        },
        startSimulation,
    };
}

export const mockServer = createMockServer({
    emit: (action, payload) => window.postMessage({ action, payload }, '*'),
});
