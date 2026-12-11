let context: AudioContext | null = null;
let soundOn = true;

export function setSoundEnabled(on: boolean): void {
  soundOn = on;
}

/** Browsers only allow audio after a tap or click, so the context is made on first use. */
function audioContext(): AudioContext | null {
  if (typeof AudioContext === 'undefined') {
    return null;
  }
  context ??= new AudioContext();
  if (context.state === 'suspended') {
    void context.resume();
  }
  return context;
}

/** The context for sound effects, or `null` when sounds are turned off. */
function audio(): AudioContext | null {
  return soundOn ? audioContext() : null;
}

interface Tone {
  readonly frequency: number;
  readonly endFrequency?: number;
  readonly duration: number;
  readonly volume: number;
  readonly type: OscillatorType;
  readonly delay?: number;
}

function playTone(ctx: AudioContext, tone: Tone): void {
  const start = ctx.currentTime + (tone.delay ?? 0);
  const end = start + tone.duration;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = tone.type;
  oscillator.frequency.setValueAtTime(tone.frequency, start);
  if (tone.endFrequency) {
    oscillator.frequency.exponentialRampToValueAtTime(tone.endFrequency, end);
  }
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(tone.volume, start + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, end);
  oscillator.connect(gain).connect(ctx.destination);
  oscillator.start(start);
  oscillator.stop(end + 0.02);
}

/** A soft bell: a pure tone with a quiet overtone that fades slowly. */
function bell(ctx: AudioContext, frequency: number, delay: number, volume: number): void {
  playTone(ctx, { frequency, duration: 0.7, volume, type: 'sine', delay });
  playTone(ctx, {
    frequency: frequency * 2.01,
    duration: 0.35,
    volume: volume * 0.3,
    type: 'sine',
    delay,
  });
}

export function playPlop(): void {
  const ctx = audio();
  if (ctx) {
    playTone(ctx, {
      frequency: 340,
      endFrequency: 150,
      duration: 0.12,
      volume: 0.22,
      type: 'sine',
    });
  }
}

const LINE_NOTES = [659.25, 783.99, 987.77, 1174.66];

export function playLineChime(lines: number): void {
  const ctx = audio();
  if (!ctx) {
    return;
  }
  const count = Math.min(LINE_NOTES.length, Math.max(2, lines + 1));
  LINE_NOTES.slice(0, count).forEach((note, i) => bell(ctx, note, i * 0.07, 0.12));
}

export function playComboChime(combo: number): void {
  const ctx = audio();
  if (!ctx) {
    return;
  }
  const step = Math.min(combo, 7);
  const base = 1318.51 * 2 ** (step / 12);
  bell(ctx, base, 0.22, 0.1);
  bell(ctx, base * 1.25, 0.3, 0.08);
}

/** A short rising arpeggio for an empty board. */
export function playFanfare(): void {
  const ctx = audio();
  if (!ctx) {
    return;
  }
  [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((note, i) =>
    bell(ctx, note, 0.3 + i * 0.09, 0.1),
  );
}

/** One bell per star on the win screen, each a little higher. */
export function playStar(index: number): void {
  const ctx = audio();
  if (ctx) {
    bell(ctx, 880 * 2 ** ((index * 4) / 12), 0, 0.12);
  }
}

/** A sparkling run of bells as a chest flips open. */
export function playChest(): void {
  const ctx = audio();
  if (!ctx) {
    return;
  }
  [783.99, 987.77, 1174.66, 1567.98].forEach((note, i) => bell(ctx, note, i * 0.06, 0.09));
}

/** Four soft chords, each held for a few seconds, played on gentle sine pads. */
const MUSIC_CHORDS: readonly (readonly number[])[] = [
  [261.63, 329.63, 392.0, 493.88],
  [220.0, 261.63, 329.63, 392.0],
  [174.61, 220.0, 261.63, 329.63],
  [196.0, 246.94, 293.66, 392.0],
];
const CHORD_SECONDS = 4;

let musicTimer: number | undefined;
const MUSIC_VOLUME = 0.03;

function playChord(ctx: AudioContext, notes: readonly number[], start: number): void {
  for (const frequency of notes) {
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(MUSIC_VOLUME / notes.length, start + 1.2);
    gain.gain.linearRampToValueAtTime(MUSIC_VOLUME / notes.length, start + CHORD_SECONDS - 0.8);
    gain.gain.linearRampToValueAtTime(0.0001, start + CHORD_SECONDS + 0.6);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start(start);
    oscillator.stop(start + CHORD_SECONDS + 0.7);
  }
}

/** Calm background music, generated as it plays; it keeps looping until stopped. */
export function startMusic(): void {
  if (musicTimer !== undefined) {
    return;
  }
  let chord = 0;
  let next = 0;
  const schedule = () => {
    const ctx = audioContext();
    if (!ctx) {
      return;
    }
    next = Math.max(next, ctx.currentTime + 0.1);
    while (next < ctx.currentTime + CHORD_SECONDS) {
      playChord(ctx, MUSIC_CHORDS[chord % MUSIC_CHORDS.length] ?? [], next);
      chord++;
      next += CHORD_SECONDS;
    }
  };
  schedule();
  musicTimer = window.setInterval(schedule, 1000);
}

export function stopMusic(): void {
  window.clearInterval(musicTimer);
  musicTimer = undefined;
}
