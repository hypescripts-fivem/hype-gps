<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue';
import { Siren } from '@lucide/vue';
import { useChannelStore } from '../store/channel';
import { useToastStore } from '../store/toasts';
import { t } from '../utils/locale';

/** Yanlışlıkla tetiklenmesin diye basılı tutma süresi */
const HOLD_MS = 1200;

const channel = useChannelStore();
const toasts = useToastStore();

const progress = ref(0);
let frame = 0;
let startedAt = 0;

const disabled = computed(() => !channel.channel);
const label = computed(() => {
    if (disabled.value) return t('panic_join_first');
    if (channel.panicActive) return progress.value > 0 ? t('panic_keep_holding_cancel') : t('panic_active_hold_cancel');
    return progress.value > 0 ? t('panic_keep_holding') : t('panic_hold');
});

function tick() {
    progress.value = Math.min(1, (performance.now() - startedAt) / HOLD_MS);
    if (progress.value >= 1) return fire();
    frame = requestAnimationFrame(tick);
}

function start() {
    if (disabled.value || channel.pending) return;
    startedAt = performance.now();
    frame = requestAnimationFrame(tick);
}

function stop() {
    cancelAnimationFrame(frame);
    progress.value = 0;
}

async function fire() {
    stop();
    const wasActive = channel.panicActive;
    const error = wasActive ? await channel.CancelPanic() : await channel.SendPanic();
    if (error) toasts.Error(error);
    else toasts.Push(wasActive ? 'info' : 'error', wasActive ? t('toast_panic_cancelled') : t('toast_panic_sent'));
}

onBeforeUnmount(stop);
</script>

<template>
    <div class="shrink-0 px-4 pb-2.5">
        <button
            type="button"
            class="relative flex h-12 w-full touch-none items-center justify-center gap-2 overflow-hidden rounded-2xl text-sm font-extrabold tracking-wider transition select-none"
            :class="
                disabled
                    ? 'cursor-not-allowed bg-bg-muted text-text-muted'
                    : channel.panicActive
                      ? 'animate-pulse bg-danger text-white'
                      : 'bg-danger/15 text-danger ring-1 ring-danger/50 hover:bg-danger/25'
            "
            :disabled="disabled"
            @pointerdown="start"
            @pointerup="stop"
            @pointerleave="stop"
            @pointercancel="stop"
        >
            <!-- Basılı tutma ilerlemesi -->
            <span
                class="absolute inset-y-0 left-0"
                :class="channel.panicActive ? 'bg-black/25' : 'bg-danger'"
                :style="{ width: `${progress * 100}%` }"
            />
            <Siren :size="18" class="relative" :class="progress > 0 && !channel.panicActive ? 'text-white' : ''" />
            <span class="relative" :class="progress > 0 && !channel.panicActive ? 'text-white' : ''">{{ label }}</span>
        </button>
    </div>
</template>
