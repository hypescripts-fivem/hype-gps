/** ESC cihazı kapatsın mı? Başka bir yerde işlendiyse ya da bir giriş alanındaysa hayır. */
export function isCloseKey(event: KeyboardEvent): boolean {
    if (event.key !== 'Escape' || event.defaultPrevented) return false;
    const target = event.target as HTMLElement | null;
    const tag = target?.tagName;
    return !(tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || !!target?.isContentEditable);
}
