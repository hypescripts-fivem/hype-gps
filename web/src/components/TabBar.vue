<script setup lang="ts">
import { Crosshair, RadioTower, ScanSearch, Settings } from '@lucide/vue';
import { useDeviceStore, type TabId } from '../store/device';
import { t } from '../utils/locale';

const device = useDeviceStore();

const TABS: { id: TabId; label: string; icon: typeof RadioTower }[] = [
    { id: 'channel', get label() { return t('tab_channel'); }, icon: RadioTower },
    { id: 'trackers', get label() { return t('tab_trackers'); }, icon: Crosshair },
    { id: 'scan', get label() { return t('tab_scan'); }, icon: ScanSearch },
    { id: 'settings', get label() { return t('tab_settings'); }, icon: Settings },
];
</script>

<template>
    <nav class="grid shrink-0 grid-cols-4 border-t border-border bg-bg-surface pb-1">
        <button
            v-for="tab in TABS"
            :key="tab.id"
            type="button"
            class="relative flex flex-col items-center gap-0.5 pt-2.5 pb-1.5 text-[10px] font-semibold transition-colors"
            :class="device.tab === tab.id ? 'text-accent' : 'text-text-muted hover:text-text-primary'"
            @click="device.SetTab(tab.id)"
        >
            <span v-if="device.tab === tab.id" class="absolute top-0 h-0.5 w-8 rounded-full bg-accent" />
            <component :is="tab.icon" :size="19" :stroke-width="device.tab === tab.id ? 2.4 : 2" />
            {{ tab.label }}
        </button>
    </nav>
</template>
