<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue';
import { Check, Delete } from '@lucide/vue';
import { Button } from '@vezironi/veyra-ui';
import { t } from '../utils/locale';

const props = withDefaults(
    defineProps<{
        modelValue: string;
        maxLength: number;
        /** Fiziksel klavyeden rakam/Backspace/Enter dinlensin mi (aynı anda tek keypad dinlemeli) */
        keyboard?: boolean;
        submitDisabled?: boolean;
        submitLabel?: string;
    }>(),
    { keyboard: true, submitDisabled: false },
);

const emit = defineEmits<{ 'update:modelValue': [value: string]; submit: [] }>();

function press(digit: string) {
    if (props.modelValue.length < props.maxLength) emit('update:modelValue', props.modelValue + digit);
}

const backspace = () => emit('update:modelValue', props.modelValue.slice(0, -1));
const submit = () => !props.submitDisabled && emit('submit');

function onKey(event: KeyboardEvent) {
    if (!props.keyboard) return;
    if (/^\d$/.test(event.key)) press(event.key);
    else if (event.key === 'Backspace') backspace();
    else if (event.key === 'Enter') submit();
    else return;
    // Odaktaki bir tuş butonu Enter/Space ile ikinci kez tıklanmasın
    event.preventDefault();
}

onMounted(() => window.addEventListener('keydown', onKey));
onBeforeUnmount(() => window.removeEventListener('keydown', onKey));

const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
/** veyra Button'ı tuş takımı boyutuna getir (mousedown.prevent: tuş odak almasın) */
const key = '!h-11 w-full !text-base tabular-nums';
/** Rakam tuşlarına hafif zemin (secondary varsayılanı arka plansız) */
const digitKey = [key, '!bg-bg-muted hover:!bg-bg-muted-hover'];
</script>

<template>
    <div class="grid grid-cols-3 gap-2">
        <Button v-for="digit in DIGITS" :key="digit" variant="secondary" size="lg" :class="digitKey" @mousedown.prevent @click="press(digit)">{{ digit }}</Button>
        <Button variant="secondary" size="lg" :class="[...digitKey, 'text-text-muted']" :aria-label="t('keypad_delete')" @mousedown.prevent @click="backspace">
            <Delete :size="19" />
        </Button>
        <Button variant="secondary" size="lg" :class="digitKey" @mousedown.prevent @click="press('0')">0</Button>
        <Button variant="primary" size="lg" :class="[key, '!gap-1 !text-sm']" :disabled="submitDisabled" @mousedown.prevent @click="submit">
            <Check :size="17" :stroke-width="2.6" />
            {{ submitLabel ?? t('keypad_connect') }}
        </Button>
    </div>
</template>
