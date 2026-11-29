<script setup lang="ts">
/** Tek ayar satırı: solda başlık (+ varsa açıklama), sağda kontrol (slot) */
defineProps<{ title: string; description?: string }>();
</script>

<template>
    <div class="flex items-center justify-between gap-3 py-2.5">
        <div class="min-w-0">
            <p class="text-sm font-semibold">{{ title }}</p>
            <p v-if="description" class="mt-0.5 text-[11px] leading-snug text-text-muted">{{ description }}</p>
        </div>
        <div class="flex shrink-0 items-center">
            <slot />
        </div>
    </div>
</template>
