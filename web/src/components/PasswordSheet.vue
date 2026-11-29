<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import { Button } from '@vezironi/veyra-ui';
import BottomSheet from './BottomSheet.vue';
import Keypad from './Keypad.vue';
import { useDeviceStore } from '../store/device';
import { t } from '../utils/locale';

/**
 * mode 'enter': şifreli kanala giriş · mode 'set': sahip şifre koyar/değiştirir/kaldırır
 * Hata durumunda üst bileşen shake() çağırır (sallanır ve giriş temizlenir).
 */
const props = defineProps<{ open: boolean; mode: 'enter' | 'set'; channelId: number; hasPassword?: boolean }>();
const emit = defineEmits<{ close: []; submit: [password: string]; remove: [] }>();

const device = useDeviceStore();
const value = ref('');
const shaking = ref(false);

const range = computed(() => device.config?.passwordLength ?? [4, 8]);
const valid = computed(() => value.value.length >= range.value[0] && value.value.length <= range.value[1]);

watch(
    () => props.open,
    (open) => {
        if (open) value.value = '';
    },
);

async function shake() {
    value.value = '';
    shaking.value = false;
    await nextTick();
    shaking.value = true;
    setTimeout(() => (shaking.value = false), 400);
}

defineExpose({ shake });

const title = computed(() => (props.mode === 'enter' ? t('password_locked_title', props.channelId) : props.hasPassword ? t('password_change') : t('password_set')));
const subtitle = computed(() => (props.mode === 'enter' ? t('password_enter') : t('password_set_hint', range.value[0], range.value[1])));
</script>

<template>
    <BottomSheet :open="open" :title="title" :subtitle="subtitle" @close="emit('close')">
        <div :class="{ 'gps-shake': shaking }">
            <div class="mb-4 flex h-12 items-center justify-center gap-2.5 rounded-2xl bg-bg-muted">
                <span
                    v-for="index in range[1]"
                    :key="index"
                    class="size-2.5 rounded-full transition"
                    :class="index <= value.length ? 'scale-110 bg-accent' : index <= range[0] ? 'bg-border' : 'bg-border/50'"
                />
            </div>
            <Keypad v-model="value" :max-length="range[1]" :submit-disabled="!valid" :submit-label="mode === 'enter' ? t('password_unlock') : t('save')" @submit="emit('submit', value)" />
            <Button v-if="mode === 'set' && hasPassword" variant="outline" class="mt-3 w-full !text-danger" @click="emit('remove')">{{ t('password_remove') }}</Button>
        </div>
    </BottomSheet>
</template>
