<script setup lang="ts">
import { CircleAlert, CircleCheck, Info } from '@lucide/vue';
import { useToastStore } from '../store/toasts';

const toasts = useToastStore();
const ICONS = { info: Info, success: CircleCheck, error: CircleAlert };
const COLORS = { info: 'text-accent', success: 'text-success', error: 'text-danger' };
</script>

<template>
    <div class="pointer-events-none absolute inset-x-3 top-10 z-40 flex flex-col gap-1.5">
        <TransitionGroup
            enter-from-class="-translate-y-2 opacity-0"
            leave-to-class="opacity-0"
            enter-active-class="transition duration-200"
            leave-active-class="transition duration-200"
        >
            <div
                v-for="toast in toasts.items"
                :key="toast.id"
                class="flex items-center gap-2 rounded-xl border border-border bg-bg-muted/95 px-3 py-2 text-xs font-medium shadow-lg backdrop-blur"
            >
                <component :is="ICONS[toast.type]" :size="15" :class="COLORS[toast.type]" class="shrink-0" />
                {{ toast.text }}
            </div>
        </TransitionGroup>
    </div>
</template>
