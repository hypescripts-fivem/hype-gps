<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue';
import { KeyRound, Lock, Satellite } from '@lucide/vue';
import { useDeviceStore } from '../store/device';
import { useChannelStore } from '../store/channel';
import { formatClock } from '../utils/format';
import { t } from '../utils/locale';

const device = useDeviceStore();
const channel = useChannelStore();

// Oyun saati gelmezse gerçek saat (dakikada bir yenilenir)
const now = ref(new Date());
const timer = setInterval(() => (now.value = new Date()), 15_000);
onBeforeUnmount(() => clearInterval(timer));

/**
 * Oyun saati Lua'dan geldiği gibi gösterilir. GTA'da oyun dakikası ~2 gerçek saniye sürdüğü için
 * yerel ilerletme yapılmaz; Lua nui/time'ı periyodik gönderir.
 */
const clock = computed(() => formatClock(device.gameTime ?? { hour: now.value.getHours(), minute: now.value.getMinutes() }));
</script>

<template>
    <div class="flex h-8 shrink-0 items-center justify-between px-4 text-[11px] font-semibold tracking-wide text-text-muted">
        <span class="tabular-nums text-text-primary">{{ clock }}</span>
        <span v-if="channel.channel" class="flex items-center gap-1 rounded-full bg-bg-muted px-2 py-0.5 text-text-primary">
            <span class="text-text-muted">{{ t('channel_short') }}</span>
            <span class="tabular-nums">{{ channel.channel.id }}</span>
            <Lock v-if="channel.channel.jobLocked" :size="10" class="text-warning" />
            <KeyRound v-else-if="channel.channel.hasPassword" :size="10" class="text-accent" />
        </span>
        <span class="flex items-center gap-1">
            <Satellite :size="12" :class="channel.channel ? 'text-success' : ''" />
            <span class="flex items-end gap-px">
                <i v-for="bar in 4" :key="bar" class="block w-[3px] rounded-sm bg-current" :style="{ height: `${3 + bar * 2}px` }" />
            </span>
        </span>
    </div>
</template>
