import { onBeforeUnmount, ref } from 'vue';

/** "4m önce" gibi göreli zamanlar için periyodik yenilenen şimdiki zaman (Unix ms) */
export function useNow(intervalMs = 15_000) {
    const now = ref(Date.now());
    const timer = setInterval(() => (now.value = Date.now()), intervalMs);
    onBeforeUnmount(() => clearInterval(timer));
    return now;
}
