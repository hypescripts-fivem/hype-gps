<script setup lang="ts">
import { computed, nextTick, ref } from 'vue';
import { Car, Eye, EyeOff, MapPin, Pencil, Trash2, User } from '@lucide/vue';
import { Badge, Tooltip } from '@vezironi/veyra-ui';
import { useTrackersStore, MAX_LABEL } from '../store/trackers';
import { useToastStore } from '../store/toasts';
import { formatDistance, timeAgo } from '../utils/format';
import { t } from '../utils/locale';
import type { Tracker } from '../types';

const props = defineProps<{ tracker: Tracker; now: number }>();

const trackers = useTrackersStore();
const toasts = useToastStore();

const editing = ref(false);
const draft = ref('');
const input = ref<HTMLInputElement | null>(null);
/** Silme iki adımlı: ilk tık onay ister */
const confirmRemove = ref(false);
let confirmTimer: ReturnType<typeof setTimeout> | undefined;

const STATUS = {
    active: { get text() { return t('tracker_status_active'); }, variant: 'success' },
    lost: { get text() { return t('tracker_status_lost'); }, variant: 'muted' },
    disabled: { get text() { return t('tracker_status_disabled'); }, variant: 'danger' },
} as const;

const status = computed(() => STATUS[props.tracker.status]);
const live = computed(() => props.tracker.status === 'active');

async function startEdit() {
    draft.value = props.tracker.label;
    editing.value = true;
    await nextTick();
    input.value?.select();
}

async function saveEdit() {
    if (!editing.value) return;
    editing.value = false;
    if (draft.value.trim() === props.tracker.label) return;
    const error = await trackers.Rename(props.tracker.id, draft.value);
    if (error) toasts.Error(error);
}

async function run(action: () => Promise<string | null>, success?: string) {
    const error = await action();
    if (error) toasts.Error(error);
    else if (success) toasts.Push('success', success);
}

function remove() {
    if (!confirmRemove.value) {
        confirmRemove.value = true;
        clearTimeout(confirmTimer);
        confirmTimer = setTimeout(() => (confirmRemove.value = false), 3000);
        return;
    }
    clearTimeout(confirmTimer);
    run(() => trackers.Remove(props.tracker.id), t('toast_tracker_removed'));
}

const iconButton = 'flex size-7 items-center justify-center rounded-lg text-text-muted transition hover:bg-bg-muted hover:text-text-primary disabled:opacity-30 disabled:hover:bg-transparent';
</script>

<template>
    <div class="rounded-lg border border-border bg-bg-surface px-2.5 pt-2 pb-1" :class="{ 'opacity-60': tracker.status === 'disabled' }">
        <div class="flex items-center gap-2.5">
            <span class="flex size-9 shrink-0 items-center justify-center rounded-lg" :class="live ? 'bg-accent/15 text-accent' : 'bg-bg-muted text-text-muted'">
                <Car v-if="tracker.type === 'vehicle'" :size="18" />
                <User v-else :size="18" />
            </span>
            <div class="min-w-0 flex-1">
                <input
                    v-if="editing"
                    ref="input"
                    v-model="draft"
                    :maxlength="MAX_LABEL"
                    class="w-full rounded-md border border-text-faint bg-bg-muted px-1.5 py-0.5 text-sm font-semibold outline-none"
                    @keydown.enter.stop="saveEdit"
                    @keydown.esc.stop="editing = false"
                    @keydown.stop
                    @keyup.stop
                    @blur="saveEdit"
                />
                <p v-else class="truncate text-sm font-semibold">{{ tracker.label }}</p>
                <Badge class="mt-1" :variant="status.variant" dot>{{ status.text }}</Badge>
                <p class="mt-1 truncate text-[11px] text-text-muted">
                    {{ live ? t('tracker_updated') : t('tracker_last_seen') }} {{ timeAgo(tracker.lastSeen, now) }}<span v-if="live && tracker.distance !== undefined" class="tabular-nums"> · {{ formatDistance(tracker.distance) }}</span>
                </p>
            </div>
        </div>
        <div class="mt-1.5 flex items-center justify-end gap-0.5 border-t border-border pt-1.5">
            <Tooltip :content="tracker.blip ? t('hide_blip') : t('show_blip')" side="top">
                <button type="button" :class="iconButton" :disabled="!live" :aria-label="tracker.blip ? t('hide_blip') : t('show_blip')" @click="run(() => trackers.ToggleBlip(tracker.id))">
                    <Eye v-if="tracker.blip" :size="15" class="text-accent" />
                    <EyeOff v-else :size="15" />
                </button>
            </Tooltip>
            <Tooltip :content="t('set_waypoint')" side="top">
                <button type="button" :class="iconButton" :disabled="!live" :aria-label="t('set_waypoint')" @click="run(() => trackers.Waypoint(tracker.id), t('toast_waypoint_set'))">
                    <MapPin :size="15" />
                </button>
            </Tooltip>
            <Tooltip :content="t('rename')" side="top">
                <button type="button" :class="iconButton" :title="t('rename')" :aria-label="t('rename')" @click="startEdit">
                    <Pencil :size="14" />
                </button>
            </Tooltip>
            <button
                type="button"
                class="flex h-7 items-center gap-1 rounded-lg px-2 text-xs font-semibold transition"
                :class="confirmRemove ? 'bg-danger text-white' : 'text-text-muted hover:bg-danger/10 hover:text-danger'"
                @click="remove"
            >
                <Trash2 :size="15" />
                <span v-if="confirmRemove">{{ t('tracker_confirm_remove') }}</span>
            </button>
        </div>
    </div>
</template>
