<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';

/**
 * frame.png (887×1774) içindeki ekran dikdörtgeni — piksel ölçümü:
 * ortadan dışa doğru tam siyah (r+g+b ≤ 6) pikseller taranarak bulundu → x 72–814, y 325–1617.
 */
const FRAME = { width: 887, height: 1774 };
const SCREEN = { x: 72, y: 325, width: 743, height: 1293 };

/** İçerik bu mantıksal genişlikte çizilir ve ekrana ölçeklenir (her çözünürlükte aynı görünüm) */
const DESIGN_WIDTH = 290;
const DESIGN_HEIGHT = Math.round((DESIGN_WIDTH * SCREEN.height) / SCREEN.width);

/** base './' ile hem dev'de hem nui:// altında çalışır */
const frameSrc = `${import.meta.env.BASE_URL}frame.png`;

const pct = (value: number, total: number) => `${(value / total) * 100}%`;
const screenStyle = {
    left: pct(SCREEN.x, FRAME.width),
    top: pct(SCREEN.y, FRAME.height),
    width: pct(SCREEN.width, FRAME.width),
    height: pct(SCREEN.height, FRAME.height),
};

const screen = ref<HTMLElement | null>(null);
const scale = ref(1);
let observer: ResizeObserver | undefined;

onMounted(() => {
    observer = new ResizeObserver(([entry]) => {
        scale.value = entry.contentRect.width / DESIGN_WIDTH;
    });
    if (screen.value) observer.observe(screen.value);
});

onBeforeUnmount(() => observer?.disconnect());
</script>

<template>
    <div class="relative select-none" :style="{ aspectRatio: `${FRAME.width} / ${FRAME.height}`, height: '46vh' }">
        <!-- Kasanın ekran bölgesi opak siyah: görsel altta, ekran içeriği tam o bölgenin üstünde -->
        <img :src="frameSrc" alt="" draggable="false" class="pointer-events-none absolute inset-0 h-full w-full" />
        <div ref="screen" class="absolute overflow-hidden rounded-[2px] bg-bg-base" :style="screenStyle">
            <div
                class="absolute top-0 left-0 flex origin-top-left flex-col text-text-primary"
                :style="{ width: `${DESIGN_WIDTH}px`, height: `${DESIGN_HEIGHT}px`, transform: `scale(${scale})` }"
            >
                <slot />
            </div>
        </div>
    </div>
</template>
