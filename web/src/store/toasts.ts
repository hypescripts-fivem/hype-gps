import { defineStore } from 'pinia';
import { errorMessage } from '../utils/errors';

export type ToastType = 'info' | 'success' | 'error';

export interface Toast {
    id: number;
    type: ToastType;
    text: string;
}

const TOAST_MS = 3000;
let nextId = 1;

export const useToastStore = defineStore('toasts', {
    state: () => ({ items: [] as Toast[] }),
    actions: {
        Push(type: ToastType, text: string) {
            const id = nextId++;
            this.items.push({ id, type, text });
            setTimeout(() => {
                this.items = this.items.filter((item) => item.id !== id);
            }, TOAST_MS);
        },
        /** NUI hata kodunu mesaja çevirip gösterir */
        Error(code?: string) {
            this.Push('error', errorMessage(code));
        },
    },
});
