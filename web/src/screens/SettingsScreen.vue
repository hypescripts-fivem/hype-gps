<script setup lang="ts">
import { computed, ref } from 'vue';
import { Bell, FlaskConical, IdCard, Moon, Palette, Smartphone, Sun } from '@lucide/vue';
import { Badge, Button, Switch, Tabs } from '@vezironi/veyra-ui';
import SettingsSection from '../components/SettingsSection.vue';
import SettingRow from '../components/SettingRow.vue';
import { useSettingsStore } from '../store/settings';
import { useDeviceStore } from '../store/device';
import { useToastStore } from '../store/toasts';
import { isNative } from '../utils/nui';
import type { GpsPlayer, Theme } from '../types';

const settings = useSettingsStore();
const device = useDeviceStore();
const toasts = useToastStore();

const callsign = ref(device.callsign);

async function saveCallsign() {
    if (await device.SetCallsign(callsign.value.trim())) {
        callsign.value = device.callsign;
        toasts.Push('success', 'Callsign saved');
    }
}

const THEMES = [
    { value: 'dark', label: 'Dark', icon: Moon },
    { value: 'light', label: 'Light', icon: Sun },
];

const theme = computed({
    get: () => settings.theme,
    set: (value: string | undefined) => (value === 'dark' || value === 'light') && settings.Set({ theme: value as Theme }),
});

const sound = computed({
    get: () => settings.sound,
    set: (value: boolean) => settings.Set({ sound: value }),
});

const access = computed(() => (device.config?.mode === 'leo' ? 'Law enforcement' : 'Everyone'));

// --- Sadece tarayıcı önizlemesi: Lua olmadan meslek/mesai değiştirip akışları denemek için ---
const PREVIEW_JOBS = [
    { value: 'police', label: 'Police' },
    { value: 'ambulance', label: 'EMS' },
    { value: 'unemployed', label: 'Civ' },
];

async function previewPlayer(patch: Partial<GpsPlayer>) {
    const { mockServer } = await import('../mock/server');
    // Lua'nın göndereceği nui/player mesajını taklit et
    device.SetPlayer(patch);
    mockServer.setPlayer(patch);
}

const previewJob = computed({
    get: () => device.player?.job,
    set: (job: string | undefined) => job && previewPlayer({ job }),
});

const previewDuty = computed({
    get: () => !!device.player?.onDuty,
    set: (onDuty: boolean) => previewPlayer({ onDuty }),
});

async function plantTracker() {
    const { mockServer } = await import('../mock/server');
    mockServer.plantVehicleTracker();
}
</script>

<template>
    <div class="flex flex-1 flex-col gap-5 px-4 pt-3 pb-3">
        <SettingsSection :icon="Palette" title="Appearance">
            <SettingRow title="Theme">
                <!-- Veyra Tabs görünümü, sadece ikon -->
                <div role="tablist" class="inline-flex gap-x-1 rounded-full border border-border bg-bg-surface p-1">
                    <button
                        v-for="item in THEMES"
                        :key="item.value"
                        type="button"
                        role="tab"
                        :aria-selected="theme === item.value"
                        :aria-label="item.label"
                        :title="item.label"
                        class="flex size-7 items-center justify-center rounded-full transition-colors"
                        :class="theme === item.value ? 'bg-bg-muted-hover text-text-primary' : 'text-text-faint hover:text-text-primary'"
                        @click="theme = item.value"
                    >
                        <component :is="item.icon" :size="15" />
                    </button>
                </div>
            </SettingRow>
        </SettingsSection>

        <SettingsSection :icon="Bell" title="Notifications">
            <SettingRow title="Alert sound" description="Siren when someone panics">
                <Switch v-model="sound" />
            </SettingRow>
        </SettingsSection>

        <SettingsSection :icon="IdCard" title="Identity">
            <div class="py-2.5">
                <p class="mb-2 text-sm font-semibold">Callsign</p>
                <form class="flex gap-2" @submit.prevent="saveCallsign">
                    <input
                        v-model="callsign"
                        maxlength="10"
                        placeholder="1-A-12"
                        class="h-9 min-w-0 flex-1 rounded-md border border-border bg-bg-surface px-3 font-mono text-sm font-bold outline-none placeholder:text-text-faint focus:border-text-faint"
                    />
                    <Button type="submit" size="sm" variant="secondary" class="!h-9">Save</Button>
                </form>
            </div>
        </SettingsSection>

        <SettingsSection :icon="Smartphone" title="Device">
            <SettingRow title="Owner">
                <span class="text-sm font-semibold">{{ device.player?.name ?? '—' }}</span>
            </SettingRow>
            <SettingRow title="Job">
                <span class="text-sm font-semibold capitalize">{{ device.player?.job ?? '—' }}</span>
            </SettingRow>
            <SettingRow title="Duty" description="Secure channels need on duty">
                <Badge :variant="device.player?.onDuty ? 'success' : 'muted'" dot>{{ device.player?.onDuty ? 'On duty' : 'Off duty' }}</Badge>
            </SettingRow>
            <SettingRow title="Access">
                <span class="text-sm font-semibold">{{ access }}</span>
            </SettingRow>
        </SettingsSection>

        <SettingsSection v-if="!isNative" :icon="FlaskConical" title="Preview only" tone="text-warning">
            <SettingRow title="Job" description="Simulate another job">
                <Tabs v-model="previewJob" :tabs="PREVIEW_JOBS" />
            </SettingRow>
            <SettingRow title="On duty">
                <Switch v-model="previewDuty" />
            </SettingRow>
            <SettingRow title="Tracker" description="Put one of yours on a nearby car">
                <Button size="sm" variant="secondary" @click="plantTracker">Plant</Button>
            </SettingRow>
            <SettingRow title="Device" description="Close to test the panic card">
                <Button size="sm" variant="outline" @click="device.Close()">Close</Button>
            </SettingRow>
        </SettingsSection>
    </div>
</template>
