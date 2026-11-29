import { beforeEach, expect, test, vi } from 'vitest';
import { createMockServer } from './server';
import type { ChannelState, Tracker } from '../types';

let emit: ReturnType<typeof vi.fn<(action: string, payload: unknown) => void>>;
let rnd = 0.5;
let server: ReturnType<typeof createMockServer>;

beforeEach(() => {
    emit = vi.fn<(action: string, payload: unknown) => void>();
    rnd = 0.5;
    server = createMockServer({ emit, random: () => rnd });
});

const join = (id: number, password?: string) => server.handle('channel:join', { id, password });

test('join 37 without password → password_required', async () => {
    expect(await join(37)).toEqual({ success: false, error: 'password_required' });
});

test('join 37 wrong password → wrong_password; correct → owner 2, 4 members', async () => {
    expect((await join(37, '0000')).error).toBe('wrong_password');
    const res = await join(37, '1234');
    expect(res.success).toBe(true);
    const state = res.data as ChannelState;
    expect(state.ownerId).toBe(2);
    expect(state.members).toHaveLength(4);
    expect(state.hasPassword).toBe(true);
});

test('join 1 as police on duty → job channel without owner', async () => {
    const state = (await join(1)).data as ChannelState;
    expect(state.jobLocked).toBe(true);
    expect(state.ownerId).toBeNull();
    expect(state.label).toBe('LSPD');
});

test('job lock and duty are enforced', async () => {
    expect((await join(2)).error).toBe('job_locked');
    server.setPlayer({ onDuty: false });
    expect((await join(1)).error).toBe('off_duty');
});

test('empty channel makes me owner; password validation', async () => {
    const state = (await join(500)).data as ChannelState;
    expect(state.ownerId).toBe(1);
    expect((await server.handle('channel:setPassword', { password: '12' })).error).toBe('invalid_password');
    expect((await server.handle('channel:setPassword', { password: 'abcd' })).error).toBe('invalid_password');
    const res = await server.handle('channel:setPassword', { password: '4321' });
    expect((res.data as ChannelState).hasPassword).toBe(true);
});

test('setPassword as non-owner → not_owner', async () => {
    await join(37, '1234');
    expect((await server.handle('channel:setPassword', { password: '9999' })).error).toBe('not_owner');
    expect((await server.handle('channel:kick', { memberId: 3 })).error).toBe('not_owner');
});

test('last member leaving resets the channel and its password', async () => {
    await join(500);
    await server.handle('channel:setPassword', { password: '4321' });
    await server.handle('channel:leave');
    const again = await join(500);
    expect(again.success).toBe(true);
    expect((again.data as ChannelState).hasPassword).toBe(false);
    expect((again.data as ChannelState).ownerId).toBe(1);
});

test('owner leaving hands ownership to earliest joinedAt', async () => {
    await join(500);
    server.addMember(500, { id: 7, name: 'Late', joinedAt: Date.now() + 2000 });
    server.addMember(500, { id: 6, name: 'Early', joinedAt: Date.now() + 1000 });
    await server.handle('channel:leave');
    expect(server.channelState(500)?.ownerId).toBe(6);
});

test('panic requires channel and broadcasts my panic flag', async () => {
    expect((await server.handle('panic:send')).error).toBe('no_channel');
    await join(37, '1234');
    emit.mockClear();
    expect((await server.handle('panic:send')).success).toBe(true);
    const call = emit.mock.calls.find(([action]) => action === 'nui/channel:members');
    expect((call?.[1] as { id: number; panic?: boolean }[]).find((m) => m.id === 1)?.panic).toBe(true);
});

test('person tracker: civilian not_allowed, police off duty off_duty', async () => {
    server.setPlayer({ job: 'unemployed' });
    expect((await server.handle('trackers:install', { type: 'player' })).error).toBe('not_allowed');
    server.setPlayer({ job: 'police', onDuty: false });
    expect((await server.handle('trackers:install', { type: 'player' })).error).toBe('off_duty');
});

test('install fails at tracker limit', async () => {
    for (let i = 0; i < 2; i++) expect((await server.handle('trackers:install', { type: 'vehicle' })).success).toBe(true);
    expect((await server.handle('trackers:install', { type: 'vehicle' })).error).toBe('limit');
});

test('install with no target nearby', async () => {
    rnd = 0.1;
    expect((await server.handle('trackers:install', { type: 'vehicle' })).error).toBe('no_target');
});

test('planted tracker is found by scan and can be disabled', async () => {
    server.plantVehicleTracker();
    const scan = await server.handle('scan:vehicle');
    const trackers = (scan.data as { trackers: { id: string }[] }).trackers;
    expect(trackers).toHaveLength(1);
    emit.mockClear();
    expect((await server.handle('scan:disable', { trackerId: trackers[0].id })).success).toBe(true);
    const call = emit.mock.calls.find(([action]) => action === 'nui/tracker');
    expect((call?.[1] as Tracker).status).toBe('disabled');
});

test('waypoint on lost tracker → no_signal', async () => {
    const lost = server.openPayload().trackers!.find((t) => t.status === 'lost')!;
    expect((await server.handle('trackers:waypoint', { id: lost.id })).error).toBe('no_signal');
});

test('close emits nui/hide', async () => {
    await server.handle('close');
    expect(emit).toHaveBeenCalledWith('nui/hide', undefined);
});
