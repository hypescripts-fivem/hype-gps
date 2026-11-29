<script setup lang="ts">
import { MapPin, Siren, X } from '@lucide/vue';
import { useChannelStore } from '../store/channel';
import { useToastStore } from '../store/toasts';
import { useNow } from '../composables/useNow';
import { timeAgo } from '../utils/format';
import { t } from '../utils/locale';

const channel = useChannelStore();
const toasts = useToastStore();
const now = useNow(15_000);

async function waypoint(memberId: number) {
    const error = await channel.Waypoint(memberId);
    if (error) toasts.Error(error);
    else toasts.Push('success', t('toast_waypoint_set'));
}
</script>

<template>
    <TransitionGroup
        tag="div"
        class="flex shrink-0 flex-col gap-1.5 px-3"
        :class="channel.alerts.length ? 'pb-2' : ''"
        enter-from-class="-translate-y-2 opacity-0"
        leave-to-class="opacity-0"
        enter-active-class="transition duration-200"
        leave-active-class="transition duration-200"
    >
        <div v-for="alert in channel.alerts" :key="alert.memberId" class="flex items-center gap-2.5 rounded-xl bg-danger px-3 py-2 text-white shadow-lg">
            <span class="relative flex size-8 shrink-0 items-center justify-center">
                <span class="gps-ping absolute inset-0 rounded-full bg-white/40" />
                <Siren :size="18" class="relative" />
            </span>
            <span class="min-w-0 flex-1">
                <span class="block truncate text-sm font-bold">{{ alert.name }}</span>
                <span class="block text-[11px] opacity-85">{{ t('panic_banner_pressed', alert.channelId) }}<template v-if="alert.callsign"> · {{ alert.callsign }}</template> · {{ timeAgo(alert.time, now) }}</span>
            </span>
            <button type="button" class="flex items-center gap-1 rounded-lg bg-white/20 px-2 py-1.5 text-xs font-bold hover:bg-white/30" @click="waypoint(alert.memberId)">
                <MapPin :size="13" />
                {{ t('panic_banner_go') }}
            </button>
            <button type="button" class="rounded-lg p-1 opacity-80 hover:bg-white/20 hover:opacity-100" :aria-label="t('dismiss')" @click="channel.ClearPanic(alert.memberId)">
                <X :size="14" />
            </button>
        </div>
    </TransitionGroup>
</template>
