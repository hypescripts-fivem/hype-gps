import { t } from './locale';

/** NUI hata kodları (spec §7.3) — her biri locales'ta err_<kod> anahtarına karşılık gelir */
const CODES = new Set([
    'access_denied',
    'job_locked',
    'off_duty',
    'password_required',
    'wrong_password',
    'out_of_range',
    'not_owner',
    'invalid_password',
    'not_found',
    'no_channel',
    'no_target',
    'not_allowed',
    'limit',
    'no_signal',
    'no_vehicle',
    'no_item',
    'rate_limited',
    'network',
    'invalid_label',
]);

/** NUI hata kodu -> arayüz mesajı */
export function errorMessage(code?: string): string {
    return code && CODES.has(code) ? t(`err_${code}`) : t('err_unknown');
}
