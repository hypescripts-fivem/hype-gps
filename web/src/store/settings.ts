import { defineStore } from 'pinia';
import { FetchNUI } from '../utils/nui';
import type { Settings } from '../types';

const STORAGE_KEY = 'hype-gps:settings';
const DEFAULTS: Settings = { theme: 'dark', sound: true };

/** localStorage'dan oku; erişilemezse ya da bozuksa null */
function readStored(): Partial<Settings> | null {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        return raw ? (JSON.parse(raw) as Partial<Settings>) : null;
    } catch {
        return null;
    }
}

function writeStored(settings: Settings) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
        /* gizli pencere / engelli depolama: sessizce geç */
    }
}

/** Geçersiz alanları varsayılana çeker */
function sanitize(value: Partial<Settings> | null | undefined): Settings {
    return {
        theme: value?.theme === 'light' || value?.theme === 'dark' ? value.theme : DEFAULTS.theme,
        sound: typeof value?.sound === 'boolean' ? value.sound : DEFAULTS.sound,
    };
}

export const useSettingsStore = defineStore('settings', {
    state: (): Settings => ({ ...DEFAULTS }),
    actions: {
        /** Lua'dan gelen ayar varsa o geçerlidir (ileride KVP doğruluk kaynağı); yoksa localStorage */
        Load(fromLua?: Settings) {
            // Lua boş tablo gönderirse json.encode({}) "[]" olur: ayar yok sayılır
            const present = !!fromLua && typeof fromLua === 'object' && !Array.isArray(fromLua) && ('theme' in fromLua || 'sound' in fromLua);
            const settings = present ? sanitize(fromLua) : sanitize(readStored());
            this.theme = settings.theme;
            this.sound = settings.sound;
            if (present) writeStored(settings);
            this.Apply();
        },
        Set(patch: Partial<Settings>) {
            const settings = sanitize({ theme: this.theme, sound: this.sound, ...patch });
            this.theme = settings.theme;
            this.sound = settings.sound;
            writeStored(settings);
            this.Apply();
            FetchNUI('settings:save', settings);
        },
        Apply() {
            const root = document.documentElement;
            // Dark varsayılandır (:root); HTML'e dark kodu yazılmaz, sadece light attribute ile açılır.
            if (this.theme === 'light') root.dataset.theme = 'light';
            else delete root.dataset.theme;
        },
    },
});
