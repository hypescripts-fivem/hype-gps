<script setup lang="ts">
import type { Component } from 'vue';
import { Button } from '@vezironi/veyra-ui';
import { useDeviceStore, type TabId } from './store/device';
import { useChannelStore } from './store/channel';
import { isNative } from './utils/nui';
import DeviceFrame from './components/DeviceFrame.vue';
import StatusBar from './components/StatusBar.vue';
import TabBar from './components/TabBar.vue';
import Toasts from './components/Toasts.vue';
import PanicButton from './components/PanicButton.vue';
import PanicBanner from './components/PanicBanner.vue';
import ClosedPanicCard from './components/ClosedPanicCard.vue';
import NoAccess from './screens/NoAccess.vue';
import ChannelScreen from './screens/ChannelScreen.vue';
import TrackersScreen from './screens/TrackersScreen.vue';
import ScanScreen from './screens/ScanScreen.vue';
import SettingsScreen from './screens/SettingsScreen.vue';

const device = useDeviceStore();
const channel = useChannelStore();

const SCREENS: Record<TabId, Component> = {
    channel: ChannelScreen,
    trackers: TrackersScreen,
    scan: ScanScreen,
    settings: SettingsScreen,
};
</script>

<template>
    <div class="pointer-events-none fixed inset-0 overflow-hidden">
        <!-- Katman 1: cihaz (sağ altta, aşağıdan kayarak açılır) -->
        <Transition
            enter-from-class="translate-y-full"
            leave-to-class="translate-y-full"
            enter-active-class="transition-transform duration-300 ease-out"
            leave-active-class="transition-transform duration-200 ease-in"
        >
            <div v-if="device.visible" class="pointer-events-auto absolute right-[4vw] -bottom-[3vh]">
                <DeviceFrame>
                    <StatusBar />
                    <NoAccess v-if="!device.canUse" />
                    <template v-else>
                        <PanicBanner />
                        <main class="gps-scroll flex min-h-0 flex-1 flex-col overflow-y-auto">
                            <component :is="SCREENS[device.tab]" />
                        </main>
                        <!-- Panik sadece bir kanala bağlıyken görünür -->
                        <Transition
                            enter-from-class="translate-y-3 opacity-0"
                            leave-to-class="translate-y-3 opacity-0"
                            enter-active-class="transition duration-200 ease-out"
                            leave-active-class="transition duration-150 ease-in"
                        >
                            <PanicButton v-if="channel.channel" />
                        </Transition>
                        <TabBar />
                    </template>
                    <Toasts />
                </DeviceFrame>
            </div>
        </Transition>

        <!-- Katman 2: cihaz kapalıyken gelen panik (odak almaz) -->
        <ClosedPanicCard />

        <!-- Tarayıcı önizlemesi: kapatılan cihazı yeniden aç -->
        <Button v-if="!isNative && !device.visible" variant="primary" class="pointer-events-auto absolute right-6 bottom-6 shadow-lg" @click="device.Show()">
            Open GPS (preview)
        </Button>
    </div>
</template>
