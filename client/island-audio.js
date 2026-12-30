// Som do mar de Nébula-7, sintetizado na hora (Web Audio, sem arquivos):
// - o mar aberto, um ronco grave e largo que nunca para;
// - ondas que chegam uma a uma: crescem, quebram, espalham espuma e voltam chiando
//   pela areia. Tamanho, ritmo e lado são sorteados, então nunca se repete como um laço;
// - uma brisa leve e, de vez em quando, a água batendo no cais.
// `createIslandAudio(context, output)` liga tudo em `output` e devolve `stop()`.

const SEA_VOLUME = 0.9;
const random = (min, max) => min + Math.random() * (max - min);

/** Ruído em laço sem emenda: o fim é misturado com o começo. `color`: "white", "pink" ou "brown". */
function noiseBuffer(context, seconds, color) {
  const rate = context.sampleRate;
  const length = Math.floor(rate * seconds), fade = Math.floor(rate * 0.5);
  const buffer = context.createBuffer(2, length, rate);
  for (let channel = 0; channel < 2; channel += 1) {
    const raw = new Float32Array(length + fade);
    let b0 = 0, b1 = 0, b2 = 0, last = 0;
    for (let i = 0; i < raw.length; i += 1) {
      const white = Math.random() * 2 - 1;
      if (color === "pink") {
        b0 = 0.99765 * b0 + white * 0.099046;
        b1 = 0.963 * b1 + white * 0.2965164;
        b2 = 0.57 * b2 + white * 1.0526913;
        raw[i] = (b0 + b1 + b2 + white * 0.1848) * 0.16;
      } else if (color === "brown") {
        last = (last + 0.02 * white) / 1.02;
        raw[i] = last * 3.2;
      } else raw[i] = white * 0.5;
    }
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < length; i += 1) {
      const t = i / fade;
      data[i] = t < 1 ? raw[i] * Math.sqrt(t) + raw[length + i] * Math.sqrt(1 - t) : raw[i];
    }
  }
  return buffer;
}

export function createIslandAudio(context, output) {
  const nodes = [];
  const timers = new Set();
  const keep = (node) => { nodes.push(node); return node; };
  const white = noiseBuffer(context, 5, "white");
  const pink = noiseBuffer(context, 9, "pink");
  const brown = noiseBuffer(context, 11, "brown");

  const sea = keep(context.createGain());
  sea.gain.value = SEA_VOLUME;
  sea.connect(output);

  const filterNode = (type, frequency, q = 0.5) => {
    const filter = context.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = q;
    return filter;
  };

  // Camada contínua, com o volume balançando bem devagar.
  const bed = (buffer, type, frequency, volume, { rate = 0.05, depth = 0.3 } = {}) => {
    const source = keep(context.createBufferSource());
    source.buffer = buffer;
    source.loop = true;
    const filter = keep(filterNode(type, frequency));
    const gain = keep(context.createGain());
    gain.gain.value = volume;
    source.connect(filter).connect(gain).connect(sea);
    source.start(0, Math.random() * buffer.duration);
    const sway = keep(context.createOscillator());
    sway.frequency.value = rate;
    const amount = keep(context.createGain());
    amount.gain.value = volume * depth;
    sway.connect(amount).connect(gain.gain);
    sway.start();
  };
  bed(brown, "lowpass", 220, 0.085, { rate: 0.043, depth: 0.35 }); // mar aberto, longe
  bed(pink, "lowpass", 800, 0.07, { rate: 0.071, depth: 0.4 }); // marulho
  bed(pink, "bandpass", 1500, 0.02, { rate: 0.031, depth: 0.7 }); // brisa

  /** Um trecho de ruído com volume e filtro desenhados por pontos [segundos, valor]. */
  const wash = (to, buffer, type, { at, length, volume, tone, q = 0.4 }) => {
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = filterNode(type, tone[0][1], q);
    const gain = context.createGain();
    const draw = (param, points, floor) => {
      param.setValueAtTime(Math.max(points[0][1], floor), at + points[0][0]);
      for (const [time, value] of points.slice(1)) param.exponentialRampToValueAtTime(Math.max(value, floor), at + time);
    };
    draw(gain.gain, volume, 0.0001);
    draw(filter.frequency, tone, 40);
    source.connect(filter).connect(gain).connect(to);
    source.start(at, Math.random() * buffer.duration);
    source.stop(at + length + 0.05);
    source.onended = () => { source.disconnect(); filter.disconnect(); gain.disconnect(); };
  };

  const panned = (from, to, at, length) => {
    if (!context.createStereoPanner) return { input: sea, free: () => {} };
    const panner = context.createStereoPanner();
    panner.pan.setValueAtTime(from, at);
    panner.pan.linearRampToValueAtTime(to, at + length);
    panner.connect(sea);
    return { input: panner, free: () => panner.disconnect() };
  };

  const later = (seconds, run) => {
    const timer = setTimeout(() => { timers.delete(timer); run(); }, seconds * 1000);
    timers.add(timer);
  };

  // Uma onda: `size` de 0 (marola) a 1 (onda grande).
  const wave = () => {
    const at = context.currentTime + 0.05;
    const size = Math.random() ** 1.4;
    const swell = random(2.2, 3.4) + size * 0.8; // vem crescendo
    const spread = random(1.6, 2.4) + size; // espalha na areia
    const back = random(2.6, 4) + size; // volta chiando
    const length = swell + spread + back;
    const side = random(-0.6, 0.6);
    const { input, free } = panned(side, side * 0.3 + random(-0.25, 0.25), at, length);
    const v = 0.22 + size * 0.26;
    // Corpo da onda: grave que abre até quebrar.
    wash(input, pink, "lowpass", {
      at, length,
      volume: [[0, 0.0001], [swell * 0.55, v * 0.28], [swell, v], [swell + spread * 0.5, v * 0.5], [swell + spread, v * 0.2], [length, 0.0001]],
      tone: [[0, 240], [swell * 0.7, 520], [swell, 1500 + size * 900], [swell + spread, 800], [length, 380]],
    });
    // Peso da quebra.
    wash(input, brown, "lowpass", {
      at, length: swell + spread,
      volume: [[0, 0.0001], [swell * 0.8, v * 0.2], [swell + 0.12, v * (0.35 + size * 0.3)], [swell + spread, 0.0001]],
      tone: [[0, 120], [swell, 260], [swell + spread, 110]],
    });
    // Espuma: chiado macio que aparece na quebra e se desfaz na volta da água.
    wash(input, white, "bandpass", {
      at, length, q: 0.35,
      volume: [[0, 0.0001], [swell * 0.75, v * 0.03], [swell + 0.25, v * 0.42], [swell + spread, v * 0.24], [swell + spread + back * 0.45, v * 0.13], [length, 0.0001]],
      tone: [[0, 1500], [swell, 2600], [swell + spread, 3600], [length, 5200]],
    });
    later(length + 0.3, free);
    // A próxima vem antes de esta terminar de voltar; às vezes o mar dá uma pausa.
    later(random(4.2, 6.6) + (Math.random() < 0.18 ? random(1.5, 3) : 0), next);
  };
  const next = () => (context.state === "running" ? wave() : later(1, next));
  // Com a aba escondida os temporizadores atrasam, mas cada onda agenda só a seguinte: nada se acumula.
  next();

  // Água batendo no cais: dois ou três "ploc" abafados.
  const lap = () => {
    if (context.state === "running") {
      const start = context.currentTime + 0.05;
      const { input, free } = panned(random(-0.8, 0.8), random(-0.8, 0.8), start, 2);
      const count = 2 + Math.floor(Math.random() * 2);
      let at = start;
      for (let i = 0; i < count; i += 1) {
        const tone = random(320, 620), length = random(0.16, 0.3);
        wash(input, pink, "bandpass", { at, length, q: 2.2, volume: [[0, 0.0001], [0.04, random(0.03, 0.06)], [length, 0.0001]], tone: [[0, tone], [length, tone * 1.5]] });
        at += random(0.28, 0.6);
      }
      later(3, free);
    }
    later(random(5, 13), lap);
  };
  later(random(3, 7), lap);

  return {
    stop() {
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
      for (const node of nodes) {
        try { node.stop?.(); } catch { /* já parado */ }
        try { node.disconnect(); } catch { /* já desligado */ }
      }
    },
  };
}
