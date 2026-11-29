let context: AudioContext | null = null;

/** İki tonlu kısa siren (~0.8 sn). Ses desteklenmezse sessizce geçer. */
export function playPanicTone(): void {
    try {
        context ??= new AudioContext();
        const ctx = context;
        const gain = ctx.createGain();
        gain.connect(ctx.destination);
        gain.gain.setValueAtTime(0.0001, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.8);

        const osc = ctx.createOscillator();
        osc.type = 'square';
        // 960 Hz / 720 Hz dönüşümlü
        [0, 0.2, 0.4, 0.6].forEach((t, i) => osc.frequency.setValueAtTime(i % 2 ? 720 : 960, ctx.currentTime + t));
        osc.connect(gain);
        osc.start();
        osc.stop(ctx.currentTime + 0.8);
    } catch {
        /* AudioContext yok */
    }
}
