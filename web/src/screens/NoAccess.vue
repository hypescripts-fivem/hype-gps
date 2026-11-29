<script setup lang="ts">
import { ShieldOff } from '@lucide/vue';
import { Button, EmptyState } from '@vezironi/veyra-ui';
import { useDeviceStore } from '../store/device';

const device = useDeviceStore();
</script>

<template>
    <div class="flex flex-1 flex-col items-center justify-center px-6">
        <EmptyState class="border-0" :icon="ShieldOff" title="No access" description="This device is restricted to law enforcement.">
            <Button variant="secondary" size="sm" @click="device.Close()">Close</Button>
        </EmptyState>
    </div>
</template>
