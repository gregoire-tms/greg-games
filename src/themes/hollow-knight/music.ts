/**
 * Musique d'ambiance originale, jouée par le navigateur (Web Audio) : de
 * lentes nappes en ré mineur, quelques notes de boîte à musique qui tombent au
 * hasard, et un souffle de vent. Rien n'est téléchargé et rien ne reprend la
 * bande originale du jeu. Côté client uniquement (hasard, horloge audio).
 */

export interface Ambient {
  /** Fondu de sortie, puis arrêt. */
  stop(): void;
}

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

/** Ré mineur 9, si bémol majeur 7, sol mineur 9, la suspendu : une boucle lente. */
const CHORDS = [
  [38, 50, 53, 57, 64],
  [34, 46, 50, 53, 57],
  [31, 43, 46, 50, 57],
  [33, 45, 50, 52, 57],
];
/** Les notes de la boîte à musique (ré mineur naturel, sans le si bémol). */
const BELLS = [62, 64, 65, 69, 72, 74, 76, 77, 81];
const CHORD_SECONDS = 10;
const VOLUME = 0.75;

/** Une réverbération : du bruit qui s'éteint sur quelques secondes. */
function impulse(ctx: AudioContext, seconds: number, decay: number): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** decay;
  }
  return buffer;
}

function noise(ctx: AudioContext, seconds: number): AudioBuffer {
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

/** Lance la musique dans `ctx` (créé ou débloqué pendant un geste du joueur). */
export function startAmbient(ctx: AudioContext): Ambient {
  const now = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.setValueAtTime(0, now);
  master.gain.linearRampToValueAtTime(VOLUME, now + 5);
  master.connect(ctx.destination);

  const reverb = ctx.createConvolver();
  reverb.buffer = impulse(ctx, 5, 2.4);
  const wet = ctx.createGain();
  wet.gain.value = 0.6;
  reverb.connect(wet).connect(master);
  const dry = ctx.createGain();
  dry.gain.value = 0.4;
  dry.connect(master);
  const bus = ctx.createGain();
  bus.connect(dry);
  bus.connect(reverb);

  // Le vent : un bruit filtré dont la couleur change lentement.
  const wind = ctx.createBufferSource();
  wind.buffer = noise(ctx, 4);
  wind.loop = true;
  const band = ctx.createBiquadFilter();
  band.type = "bandpass";
  band.frequency.value = 480;
  band.Q.value = 0.8;
  const windGain = ctx.createGain();
  windGain.gain.value = 0.02;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.04;
  const lfoDepth = ctx.createGain();
  lfoDepth.gain.value = 220;
  lfo.connect(lfoDepth).connect(band.frequency);
  wind.connect(band).connect(windGain).connect(master);
  wind.start(now);
  lfo.start(now);

  function pad(midi: number, start: number, duration: number) {
    const level = midi < 40 ? 0.07 : 0.05;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(level, start + 3.5);
    gain.gain.setValueAtTime(level, start + duration - 4);
    gain.gain.linearRampToValueAtTime(0, start + duration);
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 850;
    filter.connect(gain).connect(bus);
    for (const [type, detune] of [
      ["sine", -5],
      ["triangle", 6],
    ] as const) {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.value = hz(midi);
      osc.detune.value = detune;
      osc.connect(filter);
      osc.start(start);
      osc.stop(start + duration + 0.1);
    }
  }

  function bell(midi: number, start: number) {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(0.08, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 4);
    gain.connect(bus);
    const tone = ctx.createOscillator();
    tone.frequency.value = hz(midi);
    tone.connect(gain);
    // Une harmonique aiguë et brève : le côté « métal » de la boîte à musique.
    const shimmer = ctx.createOscillator();
    shimmer.frequency.value = hz(midi) * 3;
    const shimmerGain = ctx.createGain();
    shimmerGain.gain.setValueAtTime(0.18, start);
    shimmerGain.gain.exponentialRampToValueAtTime(0.001, start + 1.2);
    shimmer.connect(shimmerGain).connect(gain);
    for (const osc of [tone, shimmer]) {
      osc.start(start);
      osc.stop(start + 4.1);
    }
  }

  let chord = 0;
  let chordTimer = 0;
  function nextChord() {
    for (const midi of CHORDS[chord % CHORDS.length]) pad(midi, ctx.currentTime + 0.05, CHORD_SECONDS + 4);
    chord++;
    chordTimer = window.setTimeout(nextChord, CHORD_SECONDS * 1000);
  }

  // La mélodie se promène dans la gamme, une note de temps en temps.
  let step = 3;
  let bellTimer = 0;
  function nextBell() {
    step = Math.min(BELLS.length - 1, Math.max(0, step + Math.round((Math.random() - 0.5) * 4)));
    bell(BELLS[step], ctx.currentTime + 0.05);
    if (Math.random() < 0.3) bell(BELLS[Math.max(0, step - 2)], ctx.currentTime + 0.45);
    bellTimer = window.setTimeout(nextBell, 1600 + Math.random() * 3600);
  }

  nextChord();
  bellTimer = window.setTimeout(nextBell, 3500);

  return {
    stop() {
      window.clearTimeout(chordTimer);
      window.clearTimeout(bellTimer);
      const t = ctx.currentTime;
      master.gain.cancelScheduledValues(t);
      master.gain.setValueAtTime(master.gain.value, t);
      master.gain.linearRampToValueAtTime(0, t + 1.2);
      window.setTimeout(() => {
        wind.stop();
        lfo.stop();
        master.disconnect();
      }, 1400);
    },
  };
}
