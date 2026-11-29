<script setup lang="ts">
import { computed, ref } from 'vue';
import { Crown, KeyRound, Lock, LogOut, Radio, Siren, Users } from '@lucide/vue';
import { Badge, Button, Spinner } from '@vezironi/veyra-ui';
import Keypad from '../components/Keypad.vue';
import PasswordSheet from '../components/PasswordSheet.vue';
import MemberSheet from '../components/MemberSheet.vue';
import { useChannelStore } from '../store/channel';
import { useDeviceStore } from '../store/device';
import { useToastStore } from '../store/toasts';
import { channelAccess, channelDigits, findJobChannel, parseChannelInput } from '../logic/access';
import { formatDistance } from '../utils/format';
import { errorMessage } from '../utils/errors';
import { t } from '../utils/locale';

const channel = useChannelStore();
const device = useDeviceStore();
const toasts = useToastStore();

/** Hane sayısı config'deki kanal aralığından (999 → 3) */
const MAX_DIGITS = computed(() => (device.config ? channelDigits(device.config) : 3));
const input = ref('');
const passwordSheet = ref<InstanceType<typeof PasswordSheet> | null>(null);

const target = computed(() => parseChannelInput(input.value));
/** Göstergenin altındaki durum: meslek kanalı / geçersiz / açık */
const preview = computed(() => {
    if (target.value === null || !device.player || !device.config) return { text: t('channel_enter_frequency'), tone: 'text-text-muted' };
    const access = channelAccess(target.value, device.player, device.config);
    const job = findJobChannel(target.value, device.config);
    if (access === 'out_of_range') return { text: errorMessage('out_of_range'), tone: 'text-danger' };
    if (access === 'job_locked') return { text: t('channel_job_encrypted', String(job?.label)), tone: 'text-danger' };
    if (access === 'off_duty') return { text: t('channel_job_off_duty', String(job?.label)), tone: 'text-warning' };
    if (job) return { text: t('channel_job_secure', job.label), tone: 'text-success' };
    return { text: t('channel_open'), tone: 'text-accent' };
});

const jobChannels = computed(() =>
    (device.config?.jobChannels ?? []).map((job) => ({ ...job, access: device.player && device.config ? channelAccess(job.id, device.player, device.config) : 'job_locked' })),
);

async function connect(id: number | null = target.value) {
    if (id === null) return;
    const error = await channel.Join(id);
    if (error) toasts.Error(error);
    else if (channel.channel) input.value = '';
}

async function submitPassword(password: string) {
    if (channel.settingPassword) {
        const error = await channel.SetPassword(password);
        if (error) {
            toasts.Error(error);
            passwordSheet.value?.shake();
            return;
        }
        channel.settingPassword = false;
        toasts.Push('success', t('toast_password_saved'));
        return;
    }
    if (channel.passwordFor === null) return;
    const error = await channel.Join(channel.passwordFor, password);
    if (error === 'wrong_password') passwordSheet.value?.shake();
    else if (error) toasts.Error(error);
    else input.value = '';
}

async function removePassword() {
    const error = await channel.SetPassword(null);
    if (error) return toasts.Error(error);
    channel.settingPassword = false;
    toasts.Push('info', t('toast_password_removed'));
}

async function leave() {
    const error = await channel.Leave();
    if (error) toasts.Error(error);
}

function closePasswordSheet() {
    channel.settingPassword = false;
    channel.ClosePasswordPrompt();
}

const sheetOpen = computed(() => channel.settingPassword || channel.passwordFor !== null);
const myId = computed(() => device.player?.id);
</script>

<template>
    <div class="flex flex-1 flex-col">
        <!-- Bağlı değil: frekans girişi -->
        <div v-if="!channel.channel" class="flex flex-1 flex-col px-4 pt-2 pb-3">
            <p class="text-[11px] font-bold tracking-[0.18em] text-text-muted uppercase">{{ t('channel_frequency') }}</p>
            <div class="mt-2 rounded-2xl border border-border bg-bg-surface px-4 pt-3 pb-3 text-center">
                <p class="font-mono text-5xl font-bold tracking-[0.2em] tabular-nums">
                    <span class="text-text-faint">{{ '0'.repeat(Math.max(0, MAX_DIGITS - input.length)) }}</span><span class="text-text-primary">{{ input }}</span>
                </p>
                <p class="mt-1 text-xs font-semibold" :class="preview.tone">{{ preview.text }}</p>
            </div>

            <div class="mt-3">
                <Keypad
                    v-model="input"
                    :max-length="MAX_DIGITS"
                    :keyboard="!sheetOpen"
                    :submit-disabled="target === null || channel.pending"
                    @submit="connect()"
                />
            </div>

            <p v-if="jobChannels.length" class="mt-4 mb-1.5 text-[11px] font-bold tracking-[0.18em] text-text-muted uppercase">{{ t('channel_secure_channels') }}</p>
            <button
                v-for="job in jobChannels"
                :key="job.id"
                type="button"
                class="mb-1 flex items-center gap-2.5 rounded-lg border border-border bg-bg-surface px-2.5 py-1.5 text-left transition-colors"
                :class="job.access === 'ok' ? 'hover:border-text-faint hover:bg-bg-muted/60' : 'opacity-50'"
                @click="connect(job.id)"
            >
                <span class="flex size-7 shrink-0 items-center justify-center rounded-md bg-bg-muted font-mono text-xs font-bold">{{ job.id }}</span>
                <span class="flex-1">
                    <span class="block text-sm font-semibold">{{ job.label }}</span>
                    <span class="block text-[11px] text-text-muted">{{ job.access === 'off_duty' ? t('channel_go_on_duty') : job.access === 'ok' ? t('channel_tap_to_connect') : t('channel_encrypted') }}</span>
                </span>
                <Lock :size="15" :class="job.access === 'ok' ? 'text-success' : 'text-text-muted'" />
            </button>
        </div>

        <!-- Bağlı -->
        <div v-else class="flex flex-1 flex-col px-4 pt-2 pb-3">
            <div class="rounded-2xl border border-border bg-bg-surface p-3.5">
                <div class="flex items-start justify-between">
                    <div>
                        <p class="text-[11px] font-bold tracking-[0.18em] text-text-muted uppercase">{{ channel.channel.label ?? t('channel_open') }}</p>
                        <p class="mt-0.5 flex items-center gap-2 font-mono text-4xl font-bold tabular-nums">
                            {{ String(channel.channel.id).padStart(3, '0') }}
                            <Lock v-if="channel.channel.jobLocked" :size="18" class="text-warning" />
                            <KeyRound v-else-if="channel.channel.hasPassword" :size="18" class="text-accent" />
                        </p>
                    </div>
                    <Badge variant="outline" class="mt-1 !gap-1">
                        <Users :size="12" />
                        {{ channel.channel.members.length }}
                    </Badge>
                </div>
                <div class="mt-3 flex gap-2">
                    <Button v-if="channel.isOwner" size="sm" variant="secondary" class="flex-1 !gap-1.5" @click="channel.settingPassword = true">
                        <KeyRound :size="14" />
                        {{ t('channel_password') }}
                    </Button>
                    <Button size="sm" variant="danger" class="flex-1 !gap-1.5" :disabled="channel.pending" @click="leave">
                        <Spinner v-if="channel.pending" size="sm" />
                        <LogOut v-else :size="14" />
                        {{ t('channel_leave') }}
                    </Button>
                </div>
            </div>

            <p class="mt-4 mb-1.5 text-[11px] font-bold tracking-[0.18em] text-text-muted uppercase">{{ t('channel_members') }}</p>
            <TransitionGroup tag="div" class="flex flex-col gap-1.5" move-class="transition-transform duration-300">
                <button
                    v-for="member in channel.sortedMembers"
                    :key="member.id"
                    type="button"
                    class="flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition"
                    :class="member.panic ? 'animate-pulse border-danger bg-danger/15' : 'border-border bg-bg-surface hover:border-text-faint hover:bg-bg-muted/60'"
                    @click="channel.OpenMemberSheet(member.id)"
                >
                    <span
                        class="flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                        :class="member.panic ? 'bg-danger text-white' : member.id === myId ? 'bg-accent text-accent-ink' : 'bg-bg-muted'"
                    >
                        <Siren v-if="member.panic" :size="15" />
                        <template v-else>{{ member.name.split(' ').map((part) => part[0]).join('').slice(0, 2) }}</template>
                    </span>
                    <span class="min-w-0 flex-1">
                        <span class="flex items-center gap-1.5 text-sm font-semibold">
                            <span class="truncate">{{ member.name }}</span>
                            <span v-if="member.callsign" class="shrink-0 font-mono text-xs font-semibold text-text-muted">{{ member.callsign }}</span>
                            <Crown v-if="member.id === channel.channel.ownerId" :size="13" class="shrink-0 text-warning" />
                            <Badge v-if="member.id === myId" variant="muted" class="!px-1.5 !py-0 !text-[10px]">{{ t('channel_you') }}</Badge>
                        </span>
                        <span class="block text-[11px]" :class="member.panic ? 'font-semibold text-danger' : 'text-text-muted'">
                            {{ member.panic ? t('channel_member_panic') : member.id === myId ? t('channel_sharing_location') : t('channel_tracking') }}
                        </span>
                    </span>
                    <span v-if="member.distance !== undefined && member.id !== myId" class="shrink-0 text-xs font-semibold text-text-muted tabular-nums">
                        {{ formatDistance(member.distance) }}
                    </span>
                </button>
            </TransitionGroup>

            <p v-if="channel.channel.members.length === 1" class="mt-6 flex flex-col items-center gap-2 text-center text-xs text-text-muted">
                <Radio :size="22" />
                {{ t('channel_alone') }}
            </p>
        </div>

        <PasswordSheet
            ref="passwordSheet"
            :open="sheetOpen"
            :mode="channel.settingPassword ? 'set' : 'enter'"
            :channel-id="channel.settingPassword ? (channel.channel?.id ?? 0) : (channel.passwordFor ?? 0)"
            :has-password="channel.channel?.hasPassword"
            @close="closePasswordSheet"
            @submit="submitPassword"
            @remove="removePassword"
        />
        <MemberSheet />
    </div>
</template>
