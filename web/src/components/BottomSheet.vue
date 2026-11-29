<script setup lang="ts">
import { X } from '@lucide/vue';
import { t } from '../utils/locale';

defineProps<{ open: boolean; title: string; subtitle?: string }>();
const emit = defineEmits<{ close: [] }>();
</script>

<template>
    <!-- Ekranın içinde açılan alt panel; cihaz ekranının dışına taşmaz -->
    <Transition enter-from-class="opacity-0" leave-to-class="opacity-0" enter-active-class="transition duration-200" leave-active-class="transition duration-150">
        <div v-if="open" class="absolute inset-0 z-30 flex flex-col justify-end bg-black/50" @click.self="emit('close')">
            <div class="rounded-t-3xl border-t border-border bg-bg-surface px-4 pt-3 pb-5 shadow-2xl">
                <div class="mx-auto mb-3 h-1 w-10 rounded-full bg-border" />
                <div class="mb-4 flex items-start justify-between gap-3">
                    <div>
                        <p class="text-base font-bold">{{ title }}</p>
                        <p v-if="subtitle" class="mt-0.5 text-xs text-text-muted">{{ subtitle }}</p>
                    </div>
                    <button type="button" class="rounded-full bg-bg-muted p-1.5 text-text-muted hover:text-text-primary" :aria-label="t('close')" @click="emit('close')">
                        <X :size="16" />
                    </button>
                </div>
                <slot />
            </div>
        </div>
    </Transition>
</template>
