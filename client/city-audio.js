// Som de Ampéria, todo sintetizado na hora (Web Audio, sem arquivos):
// - uma música calma de fliperama (lo-fi chiptune: pad, baixo, arpejo com eco,
//   sininhos e uma batida bem macia), em laço de 8 compassos;
// - o ambiente da cidade bem baixinho: zumbido do trânsito, carros flutuantes
//   passando de um lado para o outro, buzinas longe, o zumbido da rede elétrica
//   e o sino do bonde de vez em quando.
// `createCityAudio(context, output)` liga tudo em `output` e devolve `stop()`.

const BPM = 78;
const BEAT = 60 / BPM;
const BAR = BEAT * 4;
const STEP = BEAT / 2; // colcheia
const LOOKAHEAD = 0.4;

const MUSIC_VOLUME = 0.5;
const AMBIENCE_VOLUME = 0.55;

const midi = (note) => 440 * 2 ** ((note - 69) / 12);

// Progressão sonhadora (Fmaj7 · Em7 · Dm9 · Cmaj7 / Am9 · Gsus · Fmaj9 · E7sus), um acorde por compasso.
const CHORDS = [
  { root: 41, tones: [53, 57, 60, 64] },
  { root: 40, tones: [52, 55, 59, 62] },
  { root: 38, tones: [50, 53, 57, 64] },
  { root: 36, tones: [48, 52, 55, 59] },
  { root: 45, tones: [57, 60, 64, 67] },
  { root: 43, tones: [55, 60, 62, 67] },
  { root: 41, tones: [53, 57, 64, 67] },
  { root: 40, tones: [52, 57, 59, 62] },
];
// Arpejo de 8 colcheias por compasso (índices nos tons do acorde; -1 = pausa).
const ARP = [0, 2, 1, 3, 2, -1, 1, 2];
// Melodia de sininho: [compasso, colcheia, nota, duração em colcheias].
const MELODY = [
  [0, 0, 72, 3], [0, 4, 69, 2], [0, 6, 67, 2], [1, 0, 71, 4], [1, 5, 67, 3],
  [2, 0, 69, 3], [2, 4, 72, 2], [2, 6, 74, 2], [3, 0, 71, 6],
  [4, 0, 76, 3], [4, 4, 74, 2], [4, 6, 72, 2], [5, 0, 74, 4], [5, 5, 71, 3],
  [6, 0, 72, 3], [6, 3, 69, 2], [6, 6, 67, 2], [7, 0, 68, 6],
];

function noiseBuffer(context, seconds, brown = false) {
  const length = Math.floor(context.sampleRate * seconds);
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i += 1) {
    const white = Math.random() * 2 - 1;
    if (brown) {
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.5;
    } else data[i] = white;
  }
  return buffer;
}

export function createCityAudio(context, output) {
  const nodes = [];
  const timers = [];
  const keep = (node) => { nodes.push(node); return node; };
  const white = noiseBuffer(context, 2);
  const brown = noiseBuffer(context, 4, true);

  // ---------------------------------------------------------------- mixagem
  const music = keep(context.createGain());
  music.gain.value = MUSIC_VOLUME;
  music.connect(output);
  // Um filtro passa-baixa geral deixa tudo macio, como um fliperama tocando longe.
  const warmth = keep(context.createBiquadFilter());
  warmth.type = "lowpass";
  warmth.frequency.value = 3800;
  warmth.connect(music);
  // Eco do arpejo e dos sininhos.
  const echo = keep(context.createDelay(1));
  echo.delayTime.value = STEP * 3;
  const echoFeedback = keep(context.createGain());
  echoFeedback.gain.value = 0.38;
  const echoTone = keep(context.createBiquadFilter());
  echoTone.type = "lowpass";
  echoTone.frequency.value = 1800;
  echo.connect(echoTone).connect(echoFeedback).connect(echo);
  echoTone.connect(warmth);

  const ambience = keep(context.createGain());
  ambience.gain.value = AMBIENCE_VOLUME;
  ambience.connect(output);

  // ---------------------------------------------------------------- instrumentos
  const voice = (type, frequency, at, length, { volume, attack = 0.01, release = 0.12, to = warmth, send = 0, detune = 0, filter = 0 }) => {
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, at);
    osc.detune.value = detune;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.linearRampToValueAtTime(volume, at + attack);
    gain.gain.setValueAtTime(volume, at + Math.max(attack, length - release));
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    let head = osc;
    if (filter) {
      const lowpass = context.createBiquadFilter();
      lowpass.type = "lowpass";
      lowpass.frequency.value = filter;
      head = osc.connect(lowpass);
    }
    head.connect(gain).connect(to);
    if (send) {
      const sendGain = context.createGain();
      sendGain.gain.value = send;
      gain.connect(sendGain).connect(echo);
    }
    osc.start(at);
    osc.stop(at + length + 0.05);
  };

  const pad = (tones, at) => {
    for (const note of tones) {
      for (const detune of [-7, 7]) {
        voice("sawtooth", midi(note), at, BAR + 0.25, { volume: 0.012, attack: 0.9, release: 0.8, detune, filter: 900 });
      }
    }
  };

  const bass = (root, at) => {
    voice("triangle", midi(root), at, BEAT * 1.6, { volume: 0.11, attack: 0.02, release: 0.3 });
    voice("triangle", midi(root), at + BEAT * 2.5, BEAT * 1.2, { volume: 0.08, attack: 0.02, release: 0.3 });
    voice("triangle", midi(root + 7), at + BEAT * 3.5, BEAT * 0.45, { volume: 0.06, attack: 0.02, release: 0.15 });
  };

  const arp = (tones, at) => {
    ARP.forEach((index, step) => {
      if (index < 0) return;
      voice("square", midi(tones[index] + 12), at + step * STEP, STEP * 0.8, { volume: 0.014, attack: 0.005, release: 0.12, filter: 2200, send: 0.7 });
    });
  };

  const bell = (note, at, steps) => {
    const length = Math.max(STEP * steps, 0.5);
    voice("sine", midi(note), at, length + 0.6, { volume: 0.05, attack: 0.008, release: length, send: 0.5 });
    voice("triangle", midi(note + 12), at, 0.35, { volume: 0.012, attack: 0.004, release: 0.3, send: 0.4 });
  };

  const kick = (at) => {
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.frequency.setValueAtTime(110, at);
    osc.frequency.exponentialRampToValueAtTime(42, at + 0.18);
    gain.gain.setValueAtTime(0.16, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.3);
    osc.connect(gain).connect(warmth);
    osc.start(at);
    osc.stop(at + 0.32);
  };

  const hiss = (at, length, volume, frequency, to = warmth, type = "highpass") => {
    const source = context.createBufferSource();
    source.buffer = white;
    const filter = context.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    source.connect(filter).connect(gain).connect(to);
    source.start(at, Math.random() * 1.5);
    source.stop(at + length + 0.02);
  };

  const drums = (at, bar) => {
    for (let beat = 0; beat < 4; beat += 1) {
      const time = at + beat * BEAT;
      if (beat === 0) kick(time);
      if (beat === 2) kick(time + (bar % 2 ? STEP : 0));
      if (beat === 1 || beat === 3) hiss(time, 0.16, 0.035, 1600, warmth, "bandpass"); // caixa macia (rim)
      hiss(time + STEP, 0.05, 0.018, 7000); // chimbal no contratempo
    }
  };

  // ---------------------------------------------------------------- sequenciador
  let nextBar = context.currentTime + 0.15;
  let barIndex = 0;
  const scheduleMusic = () => {
    while (nextBar < context.currentTime + LOOKAHEAD + BAR) {
      const chord = CHORDS[barIndex % CHORDS.length];
      const loop = Math.floor(barIndex / CHORDS.length);
      pad(chord.tones, nextBar);
      // A música entra aos poucos: primeiro só o pad e o baixo, depois o arpejo e a batida.
      if (barIndex >= 2) bass(chord.root, nextBar);
      if (barIndex >= 4) arp(chord.tones, nextBar);
      if (barIndex >= 8) drums(nextBar, barIndex);
      // Os sininhos tocam em laços alternados, para a música respirar.
      if (loop % 2 === 1 || barIndex < 8) {
        for (const [bar, step, note, steps] of MELODY) {
          if (bar === barIndex % CHORDS.length && barIndex >= 4) bell(note, nextBar + step * STEP, steps);
        }
      }
      nextBar += BAR;
      barIndex += 1;
    }
  };

  // ---------------------------------------------------------------- ambiente
  const loopNoise = (buffer, frequency, volume, type = "lowpass", q = 0.7) => {
    const source = keep(context.createBufferSource());
    source.buffer = buffer;
    source.loop = true;
    const filter = keep(context.createBiquadFilter());
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = q;
    const gain = keep(context.createGain());
    gain.gain.value = volume;
    source.connect(filter).connect(gain).connect(ambience);
    source.start();
    return { gain, filter };
  };

  // Ronco distante do trânsito, que sobe e desce devagar.
  const rumble = loopNoise(brown, 260, 0.11);
  const swell = keep(context.createOscillator());
  swell.frequency.value = 0.07;
  const swellDepth = keep(context.createGain());
  swellDepth.gain.value = 0.04;
  swell.connect(swellDepth).connect(rumble.gain.gain);
  swell.start();
  // Burburinho da cidade (bem abafado).
  loopNoise(white, 520, 0.006, "bandpass", 0.6);
  // Zumbido da rede elétrica de Ampéria.
  for (const [frequency, volume] of [[60, 0.012], [120, 0.006], [180, 0.002]]) {
    const hum = keep(context.createOscillator());
    hum.frequency.value = frequency;
    const gain = keep(context.createGain());
    gain.gain.value = volume;
    hum.connect(gain).connect(ambience);
    hum.start();
  }

  const panned = (pan) => {
    if (!context.createStereoPanner) return { input: ambience, panner: null };
    const panner = context.createStereoPanner();
    panner.pan.value = pan;
    panner.connect(ambience);
    return { input: panner, panner };
  };

  // Carro flutuante passando: chiado do vento + zumbido do motor que cai de tom (efeito Doppler).
  const passingCar = () => {
    const at = context.currentTime + 0.05;
    const length = 2.2 + Math.random() * 1.8;
    const fromLeft = Math.random() < 0.5;
    const { input, panner } = panned(fromLeft ? -0.9 : 0.9);
    panner?.pan.linearRampToValueAtTime(fromLeft ? 0.9 : -0.9, at + length);
    const volume = 0.02 + Math.random() * 0.025;
    const envelope = context.createGain();
    envelope.gain.setValueAtTime(0.0001, at);
    envelope.gain.exponentialRampToValueAtTime(volume, at + length * 0.5);
    envelope.gain.exponentialRampToValueAtTime(0.0001, at + length);
    envelope.connect(input);

    const wind = context.createBufferSource();
    wind.buffer = white;
    const band = context.createBiquadFilter();
    band.type = "bandpass";
    band.Q.value = 1.4;
    band.frequency.setValueAtTime(500, at);
    band.frequency.exponentialRampToValueAtTime(1400, at + length * 0.5);
    band.frequency.exponentialRampToValueAtTime(380, at + length);
    wind.connect(band).connect(envelope);
    wind.start(at, Math.random());
    wind.stop(at + length + 0.05);

    const motor = context.createOscillator();
    motor.type = "sawtooth";
    const base = 150 + Math.random() * 90;
    motor.frequency.setValueAtTime(base * 1.12, at);
    motor.frequency.linearRampToValueAtTime(base * 1.06, at + length * 0.45);
    motor.frequency.linearRampToValueAtTime(base * 0.9, at + length * 0.6);
    motor.frequency.linearRampToValueAtTime(base * 0.86, at + length);
    const motorTone = context.createBiquadFilter();
    motorTone.type = "lowpass";
    motorTone.frequency.value = 700;
    const motorGain = context.createGain();
    motorGain.gain.value = 0.25;
    motor.connect(motorTone).connect(motorGain).connect(envelope);
    motor.start(at);
    motor.stop(at + length + 0.05);
  };

  // Buzina curta lá longe.
  const horn = () => {
    const at = context.currentTime + 0.05;
    const { input } = panned(Math.random() * 1.6 - 0.8);
    const note = [349, 392, 440][Math.floor(Math.random() * 3)];
    const beeps = Math.random() < 0.5 ? 1 : 2;
    for (let i = 0; i < beeps; i += 1) {
      for (const ratio of [1, 1.26]) {
        const osc = context.createOscillator();
        osc.type = "square";
        osc.frequency.value = note * ratio;
        const tone = context.createBiquadFilter();
        tone.type = "lowpass";
        tone.frequency.value = 1100;
        const gain = context.createGain();
        const start = at + i * 0.24;
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(0.0045, start + 0.02);
        gain.gain.setValueAtTime(0.0045, start + 0.15);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.2);
        osc.connect(tone).connect(gain).connect(input);
        osc.start(start);
        osc.stop(start + 0.22);
      }
    }
  };

  // Sininho do bonde elétrico (dois toques).
  const tram = () => {
    const at = context.currentTime + 0.05;
    const { input } = panned(Math.random() * 1.2 - 0.6);
    for (const [offset, note] of [[0, 1318], [0.32, 1046]]) {
      const osc = context.createOscillator();
      osc.type = "sine";
      osc.frequency.value = note;
      const gain = context.createGain();
      gain.gain.setValueAtTime(0.008, at + offset);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + offset + 0.9);
      osc.connect(gain).connect(input);
      osc.start(at + offset);
      osc.stop(at + offset + 0.95);
    }
  };

  // Cada som solto tem seu próprio relógio, que se reagenda com um intervalo sorteado.
  const every = (min, max, play) => {
    const slot = timers.length;
    const next = () => {
      timers[slot] = setTimeout(() => {
        if (context.state === "running") play();
        next();
      }, (min + Math.random() * (max - min)) * 1000);
    };
    next();
  };
  every(2.5, 7, passingCar);
  every(14, 32, horn);
  every(35, 70, tram);

  scheduleMusic();
  const sequencer = setInterval(() => {
    // Se o relógio ficou parado (aba em segundo plano), recomeça do próximo compasso sem atropelar notas.
    if (nextBar < context.currentTime) nextBar = context.currentTime + 0.1;
    scheduleMusic();
  }, 120);

  return {
    stop() {
      clearInterval(sequencer);
      timers.forEach((timer) => clearTimeout(timer));
      for (const node of nodes) {
        try { node.stop?.(); } catch { /* já parado */ }
        try { node.disconnect(); } catch { /* já desligado */ }
      }
    },
  };
}
