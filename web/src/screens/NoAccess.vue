<script setup lang="ts">
import { ShieldOff } from '@lucide/vue';
import { Button, EmptyState } from '@vezironi/veyra-ui';
import { useDeviceStore } from '../store/device';
import { t } from '../utils/locale';

const device = useDeviceStore();
</script>

<template>
    <div class="flex flex-1 flex-col items-center justify-center px-6">
        <EmptyState class="border-0" :icon="ShieldOff" :title="t('no_access_title')" :description="t('no_access_description')">
            <Button variant="secondary" size="sm" @click="device.Close()">{{ t('close') }}</Button>
        </EmptyState>
    </div>
</template>
