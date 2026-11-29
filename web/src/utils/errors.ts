/** NUI hata kodu -> arayüz mesajı (spec §7.3'teki tüm kodlar) */
const MESSAGES: Record<string, string> = {
    access_denied: 'This device is restricted',
    job_locked: 'Encrypted channel',
    off_duty: 'Go on duty to access',
    password_required: 'Password required',
    wrong_password: 'Wrong password',
    out_of_range: 'Invalid channel',
    not_owner: 'Only the channel owner can do that',
    invalid_password: 'Password must be 4–8 digits',
    not_found: 'Not found',
    no_channel: 'Join a channel first',
    no_target: 'Nobody nearby',
    not_allowed: 'Not allowed',
    limit: 'Tracker limit reached',
    no_signal: 'No signal',
    no_vehicle: 'No vehicle nearby',
    no_item: 'You need a tracker device',
    rate_limited: 'Slow down',
    network: 'Connection error',
    invalid_label: "Name can't be empty",
};

export function errorMessage(code?: string): string {
    return (code && MESSAGES[code]) || 'Something went wrong';
}
