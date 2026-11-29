<script setup lang="ts">
import { computed } from 'vue';
import { Siren } from '@lucide/vue';
import { useChannelStore } from '../store/channel';
import { useDeviceStore } from '../store/device';
import { t } from '../utils/locale';

const channel = useChannelStore();
const device = useDeviceStore();

/** Kartın ne zaman görüneceğini store yönetir (sadece yeni gelen alarm, 10 sn, cihaz açılınca kapanır) */
const alert = computed(() => (device.visible ? null : channel.closedCard));
</script>

<template>
    <!-- Odak gerektirmez, tıklanamaz (pointer-events-none katmanın içinde) -->
    <Transition enter-from-class="translate-x-8 opacity-0" leave-to-class="translate-x-8 opacity-0" enter-active-class="transition duration-300" leave-active-class="transition duration-300">
        <div v-if="alert" class="absolute top-6 right-6 flex w-80 items-center gap-3 rounded-2xl border border-white/10 bg-[#1a0b10]/95 p-3.5 text-white shadow-2xl">
            <span class="relative flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#f43f5e]">
                <span class="gps-ping absolute inset-0 rounded-xl bg-[#f43f5e]" />
                <Siren :size="22" class="relative" />
            </span>
            <span class="min-w-0 flex-1">
                <span class="block text-[11px] font-bold tracking-[0.16em] text-[#fda4af] uppercase">{{ t('panic_card_title', alert.channelId) }}<template v-if="alert.callsign"> · {{ alert.callsign }}</template></span>
                <span class="block truncate text-sm font-bold">{{ alert.name }}</span>
                <span class="block text-xs text-white/60">{{ t('panic_card_hint') }}</span>
            </span>
        </div>
    </Transition>
</template>
