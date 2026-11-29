import { reactive } from 'vue';
import en from '../../../locales/en.json';

/** Paketlenmiş İngilizce: Lua'dan çeviri gelmeden önce (ve eksik anahtarlarda) kullanılır */
const FALLBACK: Record<string, string> = en;

const dict = reactive<Record<string, string>>({});

/** ox_lib lib.getLocales() sonucunu yükler (nui/open ile gelir) */
export function SetLocale(values: Record<string, string> | null | undefined) {
    for (const key of Object.keys(dict)) delete dict[key];
    if (values && typeof values === 'object' && !Array.isArray(values)) Object.assign(dict, values);
}

/** Anahtarı çevirir; %s / %d yer tutucuları sırayla argümanlarla doldurulur */
export function t(key: string, ...args: (string | number)[]): string {
    let text = dict[key] ?? FALLBACK[key] ?? key;
    for (const arg of args) text = text.replace(/%[sd]/, () => String(arg));
    return text;
}
