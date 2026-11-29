<script setup lang="ts">
import { computed } from 'vue';
import { MapPin, UserX } from '@lucide/vue';
import { Button } from '@vezironi/veyra-ui';
import BottomSheet from './BottomSheet.vue';
import { useChannelStore } from '../store/channel';
import { useToastStore } from '../store/toasts';
import { formatDistance } from '../utils/format';

const channel = useChannelStore();
const toasts = useToastStore();

const member = computed(() => channel.channel?.members.find((item) => item.id === channel.sheetMemberId));
const canKick = computed(() => channel.isOwner && member.value && member.value.id !== channel.me?.id);

async function waypoint() {
    if (!member.value) return;
    const error = await channel.Waypoint(member.value.id);
    if (error) toasts.Error(error);
    else toasts.Push('success', `Waypoint set to ${member.value.name}`);
    channel.sheetMemberId = null;
}

async function kick() {
    if (!member.value) return;
    const name = member.value.name;
    const error = await channel.Kick(member.value.id);
    if (error) toasts.Error(error);
    else toasts.Push('info', `${name} was removed`);
}

const action = 'w-full !justify-start !gap-3';
</script>

<template>
    <BottomSheet
        :open="!!member"
        :title="member?.name ?? ''"
        :subtitle="member?.distance !== undefined ? `${formatDistance(member.distance)} away` : undefined"
        @close="channel.sheetMemberId = null"
    >
        <div class="flex flex-col gap-1.5">
            <Button variant="secondary" :class="action" @click="waypoint">
                <MapPin :size="17" class="text-accent" />
                Set waypoint
            </Button>
            <Button v-if="canKick" variant="danger" :class="action" @click="kick">
                <UserX :size="17" />
                Kick from channel
            </Button>
        </div>
    </BottomSheet>
</template>
