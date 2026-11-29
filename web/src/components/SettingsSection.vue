<script setup lang="ts">
import type { Component } from 'vue';

/** Ayar bölümü: ikon + başlık, altında ayırıcı çizgi, sonra ayar satırları (arka plan / çerçeve yok) */
defineProps<{ icon: Component; title: string; tone?: string }>();
</script>

<template>
    <section>
        <div class="flex items-center gap-2 pb-2" :class="tone ?? 'text-text-primary'">
            <component :is="icon" :size="15" :stroke-width="2.2" />
            <h3 class="text-[13px] font-bold">{{ title }}</h3>
        </div>
        <div class="border-t border-border" />
        <div class="flex flex-col">
            <slot />
        </div>
    </section>
</template>
