<script setup lang="ts">
import { computed, ref } from 'vue';
import { Car, Crosshair, Plus, User } from '@lucide/vue';
import { Button, EmptyState } from '@vezironi/veyra-ui';
import BottomSheet from '../components/BottomSheet.vue';
import TrackerRow from '../components/TrackerRow.vue';
import { INSTALL_CANCELLED, useTrackersStore } from '../store/trackers';
import { useDeviceStore } from '../store/device';
import { useToastStore } from '../store/toasts';
import { useNow } from '../composables/useNow';
import { errorMessage } from '../utils/errors';
import { t } from '../utils/locale';
import type { Tracker } from '../types';

const trackers = useTrackersStore();
const device = useDeviceStore();
const toasts = useToastStore();
const now = useNow(15_000);

const picking = ref(false);
const max = computed(() => device.config?.maxTrackers ?? 0);
const used = computed(() => trackers.list.filter((tracker) => tracker.status !== 'disabled').length);

/** Aktif olanlar üstte, sonra sinyali kesilenler, en altta sökülenler */
const ORDER: Record<Tracker['status'], number> = { active: 0, lost: 1, disabled: 2 };
const sorted = computed(() => [...trackers.list].sort((a, b) => ORDER[a.status] - ORDER[b.status] || b.lastSeen - a.lastSeen));

async function install(type: Tracker['type']) {
    picking.value = false;
    const error = await trackers.Install(type);
    if (error === INSTALL_CANCELLED) return;
    if (error === 'no_target') toasts.Push('error', type === 'vehicle' ? t('err_no_vehicle') : t('trackers_no_person'));
    else if (error) toasts.Push('error', errorMessage(error));
    else toasts.Push('success', type === 'vehicle' ? t('toast_tracker_attached_vehicle') : t('toast_tracker_placed_person'));
}

const option = 'flex w-full items-center gap-3 rounded-lg bg-bg-muted px-3 py-2.5 text-left transition hover:bg-bg-muted-hover';
</script>

<template>
    <div class="flex flex-1 flex-col px-4 pt-2 pb-3">
        <div class="mb-3 flex items-center justify-between">
            <div>
                <p class="text-[11px] font-bold tracking-[0.18em] text-text-muted uppercase">{{ t('trackers_title') }}</p>
                <p class="mt-0.5 text-xs text-text-muted">
                    <span class="font-semibold text-text-primary tabular-nums">{{ used }}/{{ max }}</span>
                    {{ t('trackers_in_use') }}
                </p>
            </div>
            <Button size="sm" variant="primary" class="!gap-1" :disabled="trackers.atLimit || trackers.pending" @click="picking = true">
                <Plus :size="15" :stroke-width="2.6" />
                {{ t('trackers_install') }}
            </Button>
        </div>

        <div v-if="sorted.length" class="flex flex-col gap-2">
            <TrackerRow v-for="tracker in sorted" :key="tracker.id" :tracker="tracker" :now="now" />
        </div>
        <EmptyState
            v-else
            class="mt-6 border-0"
            :icon="Crosshair"
            :title="t('trackers_empty_title')"
            :description="t('trackers_empty_description')"
        />

        <BottomSheet :open="picking" :title="t('trackers_install_title')" :subtitle="t('trackers_install_subtitle')" @close="picking = false">
            <div class="flex flex-col gap-1.5">
                <button type="button" :class="option" @click="install('vehicle')">
                    <span class="flex size-9 items-center justify-center rounded-lg bg-accent/15 text-accent"><Car :size="18" /></span>
                    <span>
                        <span class="block text-sm font-semibold">{{ t('trackers_vehicle') }}</span>
                        <span class="block text-[11px] text-text-muted">{{ t('trackers_vehicle_description') }}</span>
                    </span>
                </button>
                <button v-if="device.canTrackPlayers" type="button" :class="option" @click="install('player')">
                    <span class="flex size-9 items-center justify-center rounded-lg bg-warning/15 text-warning"><User :size="18" /></span>
                    <span>
                        <span class="block text-sm font-semibold">{{ t('trackers_person') }}</span>
                        <span class="block text-[11px] text-text-muted">{{ t('trackers_person_description') }}</span>
                    </span>
                </button>
            </div>
        </BottomSheet>
    </div>
</template>
