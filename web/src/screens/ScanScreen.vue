<script setup lang="ts">
import { computed } from 'vue';
import { CarFront, CircleCheck, ShieldAlert, ShieldOff, TriangleAlert } from '@lucide/vue';
import { Button } from '@vezironi/veyra-ui';
import { useScanStore } from '../store/scan';
import { useToastStore } from '../store/toasts';
import { errorMessage } from '../utils/errors';

const scan = useScanStore();
const toasts = useToastStore();

const found = computed(() => scan.result?.trackers ?? []);
const remaining = computed(() => found.value.filter((tracker) => !tracker.disabled).length);

async function disable(id: string) {
    const error = await scan.Disable(id);
    if (error) toasts.Error(error);
    else toasts.Push('success', 'Tracker disabled');
}
</script>

<template>
    <div class="flex flex-1 flex-col items-center px-4 pt-4 pb-3">
        <!-- Radar -->
        <button
            type="button"
            class="relative mt-2 flex size-48 items-center justify-center rounded-full border border-border bg-bg-surface transition disabled:cursor-wait"
            :disabled="scan.status === 'scanning'"
            @click="scan.Scan()"
        >
            <span class="absolute inset-6 rounded-full border border-border/70" />
            <span class="absolute inset-14 rounded-full border border-border/50" />
            <template v-if="scan.status === 'scanning'">
                <span class="gps-ping absolute inset-10 rounded-full bg-accent/25" />
                <span class="gps-sweep absolute inset-0 rounded-full" style="background: conic-gradient(from 0deg, transparent 0deg, transparent 290deg, color-mix(in srgb, var(--color-accent) 45%, transparent) 360deg)" />
            </template>
            <span class="relative flex flex-col items-center gap-1">
                <CarFront :size="30" :class="scan.status === 'scanning' ? 'text-accent' : 'text-text-muted'" />
                <span class="text-xs font-bold tracking-wider uppercase" :class="scan.status === 'scanning' ? 'text-accent' : ''">
                    {{ scan.status === 'scanning' ? 'Scanning…' : 'Scan vehicle' }}
                </span>
            </span>
        </button>
        <p class="mt-3 text-center text-xs text-text-muted">Stand next to a vehicle to sweep it for GPS trackers.</p>

        <!-- Sonuç -->
        <div v-if="scan.status === 'done'" class="mt-5 w-full rounded-2xl border border-border bg-bg-surface p-3.5">
            <div v-if="scan.error" class="flex items-center gap-3">
                <TriangleAlert :size="20" class="text-warning" />
                <p class="text-sm font-semibold">{{ errorMessage(scan.error) }}</p>
            </div>
            <template v-else-if="scan.result">
                <div class="flex items-center gap-3">
                    <span
                        class="flex size-9 items-center justify-center rounded-lg"
                        :class="remaining ? 'bg-danger/15 text-danger' : 'bg-success/15 text-success'"
                    >
                        <ShieldAlert v-if="remaining" :size="18" />
                        <CircleCheck v-else :size="18" />
                    </span>
                    <div>
                        <p class="text-sm font-bold">
                            {{ found.length === 0 ? 'Vehicle clean' : remaining ? `${remaining} tracker${remaining > 1 ? 's' : ''} found` : 'All trackers disabled' }}
                        </p>
                        <p class="font-mono text-[11px] text-text-muted">{{ scan.result.plate }} · {{ scan.result.model }}</p>
                    </div>
                </div>
                <div v-for="(tracker, index) in found" :key="tracker.id" class="mt-2.5 flex items-center justify-between rounded-lg bg-bg-muted px-2.5 py-1.5">
                    <span class="text-xs font-semibold">GPS tracker #{{ index + 1 }}</span>
                    <span v-if="tracker.disabled" class="flex items-center gap-1 text-xs font-semibold text-text-muted"><ShieldOff :size="13" /> Disabled</span>
                    <Button v-else size="sm" variant="danger" @click="disable(tracker.id)">Disable</Button>
                </div>
            </template>
        </div>
    </div>
</template>
