// ============================================================
// audio.js — Web Audio API 合成音效
// ============================================================

let audioCtx = null;

function getCtx() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    return audioCtx;
}

function playTone(freq, duration, type = 'square', volume = 0.08) {
    try {
        const ctx = getCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, ctx.currentTime);
        gain.gain.setValueAtTime(volume, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + duration);
    } catch (e) {
        // 靜默失敗
    }
}

export const Audio = {
    move() {
        playTone(200, 0.05, 'square', 0.04);
    },
    rotate() {
        playTone(400, 0.08, 'sine', 0.06);
    },
    drop() {
        playTone(150, 0.15, 'triangle', 0.1);
    },
    lock() {
        playTone(100, 0.12, 'square', 0.06);
    },
    clear(lines) {
        const freqs = [523, 659, 784, 1047];
        for (let i = 0; i < Math.min(lines, 4); i++) {
            setTimeout(() => playTone(freqs[i], 0.15, 'sine', 0.1), i * 80);
        }
    },
    hold() {
        playTone(330, 0.06, 'sine', 0.05);
        setTimeout(() => playTone(440, 0.06, 'sine', 0.05), 60);
    },
    gameOver() {
        const freqs = [400, 350, 300, 250, 200];
        freqs.forEach((f, i) => {
            setTimeout(() => playTone(f, 0.3, 'sawtooth', 0.06), i * 150);
        });
    },
    start() {
        const freqs = [262, 330, 392, 523];
        freqs.forEach((f, i) => {
            setTimeout(() => playTone(f, 0.1, 'sine', 0.08), i * 80);
        });
    },
    pause() {
        playTone(300, 0.15, 'triangle', 0.06);
    },
    resume() {
        playTone(500, 0.1, 'sine', 0.06);
    }
};
