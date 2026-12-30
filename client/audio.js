import {
  initializeAudioPreferenceSync,
  subscribeAudioMuted,
} from "./audio-preference.js";
import { createCityAudio } from "./city-audio.js";
import { createIslandAudio } from "./island-audio.js";

const menuTheme = new Audio("/sounds/menu.mp3");
const superMenuTheme = new Audio("/sounds/menu-overdrive.mp3");
const hoverSound = new Audio("/sounds/scrollmouse.mp3");
const clickSound = new Audio("/sounds/clickbutton.mp3");
const luaSoftSound = new Audio("/sounds/luasoft.mp3");
const countdownSound = new Audio("/sounds/contagemregressiva.mp3");
const battleTheme = new Audio("/sounds/battletheme.mp3");
const superBattleTheme = new Audio("/sounds/battle-overdrive.mp3");
const deathSound = new Audio("/sounds/deathsound.mp3");
const walkingSound = new Audio("/sounds/walking.wav");
const bombExplosionSound = new Audio("/sounds/bombexploding.wav");
const winSound = new Audio("/sounds/winsound.mp3");
const drawSound = new Audio("/sounds/drawgame.mp3");

const audioChannels = [
  menuTheme,
  superMenuTheme,
  hoverSound,
  clickSound,
  luaSoftSound,
  countdownSound,
  battleTheme,
  superBattleTheme,
  deathSound,
  walkingSound,
  bombExplosionSound,
  winSound,
  drawSound,
];

menuTheme.loop = true;
menuTheme.preload = "auto";
menuTheme.volume = 0.24;
superMenuTheme.loop = true;
superMenuTheme.preload = "auto";
superMenuTheme.volume = 0.26;
hoverSound.preload = "auto";
hoverSound.volume = 0.28;
clickSound.preload = "auto";
clickSound.volume = 0.42;
luaSoftSound.preload = "auto";
luaSoftSound.volume = 0.68;
countdownSound.preload = "auto";
countdownSound.volume = 0.62;
battleTheme.preload = "auto";
battleTheme.loop = true;
battleTheme.volume = 0.16;
superBattleTheme.preload = "auto";
superBattleTheme.loop = true;
superBattleTheme.volume = 0.18;
deathSound.preload = "auto";
deathSound.volume = 0.52;
walkingSound.preload = "auto";
walkingSound.loop = true;
walkingSound.volume = 0.14;
bombExplosionSound.preload = "auto";
bombExplosionSound.volume = 0.42;
winSound.preload = "auto";
winSound.volume = 0.5;
drawSound.preload = "auto";
drawSound.volume = 0.58;
let oceanRequested = false;
let islandSession = null;

// O mute é aplicado no próprio elemento de áudio. Assim músicas que já estavam
// tocando continuam sincronizadas em silêncio e voltam instantaneamente quando
// o jogador reativa o som, sem reiniciar a faixa ou escapar algum efeito.
let synthMuted = false;
let cityRequested = false;
let citySession = null;
subscribeAudioMuted((muted) => {
  for (const audio of audioChannels) audio.muted = muted;
  synthMuted = muted;
  applyAmbienceMute(citySession);
  applyAmbienceMute(islandSession);
});

// Efeitos curtos de fliperama sintetizados na hora (sem arquivo de áudio).
let synthContext = null;
function audioContext() {
  if (typeof window === "undefined") return null;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return null;
  synthContext ??= new AudioContextClass();
  return synthContext;
}

function chiptune(notes, { type = "square", volume = 0.06 } = {}) {
  if (!audioUnlocked || synthMuted || typeof window === "undefined") return;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;
  try {
    synthContext ??= new AudioContextClass();
    const start = synthContext.currentTime;
    for (const [frequency, at, length, endFrequency = frequency] of notes) {
      const oscillator = synthContext.createOscillator();
      const gain = synthContext.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, start + at);
      oscillator.frequency.exponentialRampToValueAtTime(endFrequency, start + at + length);
      gain.gain.setValueAtTime(volume, start + at);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + at + length);
      oscillator.connect(gain).connect(synthContext.destination);
      oscillator.start(start + at);
      oscillator.stop(start + at + length + 0.02);
    }
  } catch {
    // Sem áudio sintetizado neste navegador: o jogo segue em silêncio.
  }
}

/** Golem arremessando uma pedrinha: um "fiu" curto descendo. */
export function playThrowSound() {
  chiptune([[620, 0, 0.12, 180]], { type: "triangle", volume: 0.08 });
}

/** Tentáculo do Kraken batendo na areia: baque grave. */
export function playSlamSound() {
  chiptune([[140, 0, 0.22, 45]], { type: "sawtooth", volume: 0.07 });
}

/** Kraken ferido: guincho descendo. */
export function playBossHitSound() {
  chiptune([[880, 0, 0.1, 420], [700, 0.09, 0.18, 160]], { type: "square", volume: 0.07 });
}

/** Placa da bobina girando: clique metálico; no lugar certo, um sininho. */
export function playPlateSound(right = false) {
  chiptune([[240, 0, 0.05, 170], [330, 0.06, 0.05, 260]], { type: "square", volume: 0.05 });
  if (right) chiptune([[784, 0.12, 0.08], [1175, 0.19, 0.16]], { type: "triangle", volume: 0.08 });
}

/** Energia descendo para o chão: estalo longo e o zumbido que se apaga. */
export function playDischargeSound() {
  chiptune(Array.from({ length: 9 }, (_, i) => [1500 - i * 130, i * 0.055, 0.05, 240 + (i % 3) * 160]), { type: "sawtooth", volume: 0.05 });
  chiptune([[180, 0, 0.8, 42]], { type: "sawtooth", volume: 0.06 });
}

/** A bobina passou do limite: sirene subindo duas vezes e um trovão. */
export function playSurgeSound() {
  chiptune([[330, 0, 0.32, 740], [330, 0.36, 0.32, 740]], { type: "square", volume: 0.045 });
  chiptune([[110, 0.7, 0.6, 36]], { type: "sawtooth", volume: 0.08 });
}

/** Rugido do Kraken (cutscene e derrota): ruído grave tremido. */
export function playBossRoarSound() {
  chiptune([[95, 0, 0.5, 60], [120, 0.05, 0.6, 70], [80, 0.25, 0.7, 40]], { type: "sawtooth", volume: 0.06 });
}

/** Item coletado: arpejo subindo. */
export function playPickupSound() {
  chiptune([[523, 0, 0.08], [659, 0.07, 0.08], [784, 0.14, 0.08], [1047, 0.21, 0.16]]);
}

/** Miado do Fiapo: sobe e desce, como "mi-au". `strength` (0–1) é a distância. */
export function playMeowSound(strength = 1) {
  chiptune([[620, 0, 0.16, 980], [980, 0.15, 0.32, 480]], { type: "triangle", volume: 0.02 + strength * 0.08 });
}

/** Ronronado depois de um carinho: vibração grave e um miadinho feliz. */
export function playPurrSound() {
  chiptune(Array.from({ length: 7 }, (_, i) => [92, i * 0.07, 0.06, 74]), { type: "sawtooth", volume: 0.05 });
  chiptune([[740, 0.1, 0.12, 1100], [1100, 0.22, 0.16, 880]], { type: "triangle", volume: 0.06 });
}

/** Gerador religado: o zumbido sobe e termina num acorde. */
export function playPowerUpSound() {
  chiptune([[70, 0, 0.55, 420]], { type: "sawtooth", volume: 0.05 });
  chiptune([[523, 0.42, 0.12], [784, 0.5, 0.12], [1047, 0.58, 0.3]], { type: "square", volume: 0.05 });
}

/** Alarme curto: um Vigia viu o jogador (ou um setor vai ser eletrificado). */
export function playAlertSound() {
  chiptune([[1320, 0, 0.09], [990, 0.1, 0.09], [1320, 0.2, 0.12]], { type: "square", volume: 0.045 });
}

/** Choque forte: estalo grave com chiado. */
export function playShockSound() {
  chiptune([[1800, 0, 0.06, 240], [140, 0, 0.3, 70], [2400, 0.07, 0.05, 500], [1500, 0.14, 0.07, 200]], { type: "sawtooth", volume: 0.045 });
}

/** "Psst!": o Corvo chamando da caixa. */
export function playPsstSound() {
  chiptune([[3200, 0, 0.05, 2600], [3600, 0.06, 0.05, 3000], [3000, 0.12, 0.16, 1700]], { type: "sawtooth", volume: 0.012 });
}

/** A caixa de papelão caindo por cima do jogador: um "tum" abafado. */
export function playBoxSound() {
  chiptune([[210, 0, 0.07, 110], [150, 0.06, 0.09, 80]], { type: "triangle", volume: 0.12 });
}

/** "Hã?": o holofote pegou alguém. */
export function playSpottedSound() {
  chiptune([[520, 0, 0.08, 700], [780, 0.08, 0.12, 1040]], { type: "square", volume: 0.035 });
}

/** Sirene do armazém: dois gemidos que sobem e descem. */
export function playSirenSound() {
  chiptune([[480, 0, 0.35, 960], [960, 0.35, 0.35, 480], [480, 0.7, 0.35, 960], [960, 1.05, 0.4, 480]], { type: "sawtooth", volume: 0.035 });
}

/** Sininho do elevador chegando: "dim-dom". */
export function playElevatorDing() {
  chiptune([[1319, 0, 0.22], [1047, 0.2, 0.42]], { type: "triangle", volume: 0.11 });
}

/** Elevador andando: o motor pega, zumbe e freia. */
export function playElevatorRide() {
  chiptune([[62, 0.3, 0.6, 118], [118, 0.9, 1.5, 124], [124, 2.4, 0.7, 58]], { type: "sawtooth", volume: 0.035 });
  chiptune([[523, 0.7, 0.16], [659, 0.95, 0.16], [784, 1.2, 0.16], [659, 1.45, 0.16], [880, 1.7, 0.16], [784, 1.95, 0.3]], { type: "triangle", volume: 0.045 });
}

/** O elevador travando no meio do caminho: tranco e rangido. */
export function playElevatorJolt() {
  chiptune([[180, 0, 0.18, 50], [90, 0.12, 0.4, 38], [1500, 0.16, 0.35, 700], [1200, 0.5, 0.3, 600]], { type: "sawtooth", volume: 0.05 });
}

/** Explosão batendo no escudo ou na manopla: um "tém" metálico. */
export function playShieldSound() {
  chiptune([[1480, 0, 0.05, 1300], [990, 0.02, 0.3, 930], [2210, 0, 0.12, 2050]], { type: "square", volume: 0.035 });
}

/** Esteira ligando ou trocando de sentido. */
export function playBeltSound() {
  chiptune([[110, 0, 0.12, 160], [160, 0.12, 0.2, 220]], { type: "square", volume: 0.035 });
}

/** Apito do Guarda Bento: dois trinados agudos. */
export function playWhistleSound() {
  chiptune(Array.from({ length: 9 }, (_, i) => [i % 2 ? 2350 : 2050, (i > 3 ? 0.08 : 0) + i * 0.04, 0.045]), { type: "square", volume: 0.022 });
}

/** Peixe entrando ou saindo da água. */
export function playSplashSound() {
  chiptune([[320, 0, 0.08, 900], [700, 0.05, 0.12, 260], [1200, 0.08, 0.06, 500]], { type: "triangle", volume: 0.05 });
}

/** O Bagrão sugando o ar: um uivo que sobe. */
export function playSuctionSound() {
  chiptune([[90, 0, 1.4, 340], [130, 0.1, 1.3, 460]], { type: "sawtooth", volume: 0.03 });
}

/** Pipocas estourando em sequência. */
export function playPopcornSound() {
  chiptune(Array.from({ length: 7 }, (_, i) => [620 + ((i * 7) % 5) * 90, i * 0.07 + (i % 2) * 0.02, 0.04, 240]), { type: "square", volume: 0.03 });
}

/** Dando corda num brinquedo: catraca que acelera. */
export function playWindUpSound() {
  chiptune(Array.from({ length: 9 }, (_, i) => [280 + i * 45, i * 0.055, 0.025]), { type: "square", volume: 0.03 });
}

/** Barraca acesa de novo: arpejo de feira. */
export function playStallLitSound() {
  chiptune([[523, 0, 0.1], [659, 0.09, 0.1], [784, 0.18, 0.1], [1047, 0.27, 0.12], [784, 0.38, 0.08], [1319, 0.46, 0.3]], { type: "triangle", volume: 0.07 });
}

/** Tiro do Bipe: um "piu" curtinho e baixo, porque sai vários por segundo. */
export function playDroneShot() {
  chiptune([[1250, 0, 0.07, 420]], { type: "square", volume: 0.014 });
}

/** Tiro acertando sem destruir. */
export function playTickSound() {
  chiptune([[300, 0, 0.03, 190]], { type: "square", volume: 0.022 });
}

/** Pulso do drone: uma onda que desce e some. */
export function playPulseSound() {
  chiptune([[1600, 0, 0.5, 90], [820, 0.04, 0.6, 60]], { type: "sawtooth", volume: 0.045 });
  chiptune([[2100, 0, 0.18, 2600]], { type: "triangle", volume: 0.05 });
}

/** Encomenda entregue: campainha e arpejo. */
export function playDeliverySound() {
  chiptune([[1319, 0, 0.16], [1047, 0.15, 0.24]], { type: "triangle", volume: 0.09 });
  chiptune([[523, 0.42, 0.09], [659, 0.5, 0.09], [784, 0.58, 0.09], [1047, 0.66, 0.26]], { type: "square", volume: 0.04 });
}

/** O raio do Gavião. */
export function playLaserBeam() {
  chiptune([[180, 0, 0.75, 120], [1900, 0, 0.7, 900], [364, 0, 0.75, 236]], { type: "sawtooth", volume: 0.035 });
}

/** Drone reprogramado: três bipes que sobem e um "tcharã" curto. */
export function playReprogramSound() {
  chiptune([[740, 0, 0.06], [988, 0.07, 0.06], [1480, 0.14, 0.18, 1760]], { type: "square", volume: 0.035 });
  chiptune([[370, 0.14, 0.24, 440]], { type: "triangle", volume: 0.07 });
}

/** Prensa hidráulica carregando: chiado que sobe. */
export function playPressSound() {
  chiptune([[70, 0, 1.1, 190], [2400, 0, 0.12, 1800], [2400, 0.5, 0.1, 1800]], { type: "sawtooth", volume: 0.022 });
}

/** GLUP: a bomba desceu. */
export function playGulpSound() {
  chiptune([[420, 0, 0.12, 120], [160, 0.14, 0.16, 70]], { type: "sine", volume: 0.14 });
}

let menuMusicActive = false;
let menuMusicMode = "classic";
let audioUnlocked = false;
let lastHoverAt = 0;

function play(audio, restart = false) {
  if (!audioUnlocked) return;
  if (restart) audio.currentTime = 0;
  audio.play().catch(() => {});
}

function stop(audio) {
  audio.pause();
  audio.currentTime = 0;
}

function inMenuInterface(target) {
  return target.closest(".menu-home, .lobby-shell, .center-shell, .room-transition, .result-overlay");
}

function activeMenuTheme() {
  return menuMusicMode === "super" ? superMenuTheme : menuTheme;
}

export function setMenuMusicActive(active, mode = "classic") {
  menuMusicActive = active;
  menuMusicMode = mode === "super" ? "super" : "classic";
  if (active) {
    if (cityRequested) stopCityAmbience();
    stopMatchAudio();
    const nextTheme = activeMenuTheme();
    const previousTheme = nextTheme === menuTheme ? superMenuTheme : menuTheme;
    if (!previousTheme.paused) stop(previousTheme);
    play(nextTheme);
  } else {
    stop(menuTheme);
    stop(superMenuTheme);
  }
}

export function playMatchCountdown() {
  stop(battleTheme);
  stop(superBattleTheme);
  play(countdownSound, true);
}

export function startBattleTheme(mode = "classic") {
  if (cityRequested) stopCityAmbience();
  stop(countdownSound);
  stop(battleTheme);
  stop(superBattleTheme);
  play(mode === "super" ? superBattleTheme : battleTheme, true);
}

export function stopMatchAudio() {
  stop(countdownSound);
  stop(battleTheme);
  stop(superBattleTheme);
  stop(walkingSound);
  stop(winSound);
  stop(drawSound);
}

export function playWinSound() {
  stop(countdownSound);
  stop(battleTheme);
  stop(superBattleTheme);
  stop(walkingSound);
  play(winSound, true);
}

export function playDrawSound() {
  stop(countdownSound);
  stop(battleTheme);
  stop(superBattleTheme);
  stop(walkingSound);
  stop(winSound);
  play(drawSound, true);
}

export function playDeathSound() {
  play(deathSound, true);
}

export function playBombExplosionSound() {
  play(bombExplosionSound, true);
}

export function setWalkingSoundActive(active) {
  if (active) {
    if (walkingSound.paused) play(walkingSound);
  } else if (!walkingSound.paused) stop(walkingSound);
}

const AMBIENCE_FADE = 1.6;

function applyAmbienceMute(session) {
  if (!session || !synthContext) return;
  const now = synthContext.currentTime;
  session.mute.gain.cancelScheduledValues(now);
  session.mute.gain.setTargetAtTime(synthMuted ? 0 : 1, now, 0.05);
}

/** Liga um ambiente sintetizado (o mar da ilha ou a cidade) com entrada suave. */
function openAmbience(createEngine) {
  const context = audioContext();
  if (!context) return null;
  try {
    context.resume?.().catch(() => {});
    const mute = context.createGain();
    mute.gain.value = synthMuted ? 0 : 1;
    const fade = context.createGain();
    fade.gain.setValueAtTime(0.0001, context.currentTime);
    fade.gain.exponentialRampToValueAtTime(1, context.currentTime + AMBIENCE_FADE);
    fade.connect(mute).connect(context.destination);
    return { mute, fade, engine: createEngine(context, fade) };
  } catch {
    return null;
  }
}

/** Desliga um ambiente com saída suave. */
function closeAmbience(session) {
  if (!session || !synthContext) return;
  const now = synthContext.currentTime;
  session.fade.gain.cancelScheduledValues(now);
  session.fade.gain.setValueAtTime(Math.max(session.fade.gain.value, 0.0001), now);
  session.fade.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);
  setTimeout(() => {
    session.engine.stop();
    session.fade.disconnect();
    session.mute.disconnect();
  }, 600);
}

// O mar de Nébula-7 (island-audio.js).
export function startIslandAmbience() {
  if (typeof window === "undefined") return;
  oceanRequested = true;
  setMenuMusicActive(false);
  if (!audioUnlocked || islandSession) return;
  islandSession = openAmbience(createIslandAudio);
}

export function stopIslandAmbience() {
  oceanRequested = false;
  closeAmbience(islandSession);
  islandSession = null;
}

// Música calma de fliperama + ambiente de Ampéria (city-audio.js).
export function startCityAmbience() {
  cityRequested = true;
  setMenuMusicActive(false);
  stopIslandAmbience();
  if (!audioUnlocked || citySession) return;
  citySession = openAmbience(createCityAudio);
}

export function stopCityAmbience() {
  cityRequested = false;
  closeAmbience(citySession);
  citySession = null;
}

export function playLuaSoftSound() {
  play(luaSoftSound, true);
}

export function initializeAudio() {
  initializeAudioPreferenceSync();
  const unlock = () => {
    audioUnlocked = true;
    if (menuMusicActive) play(activeMenuTheme());
    if (oceanRequested) startIslandAmbience();
    if (cityRequested) startCityAmbience();
  };

  window.addEventListener("pointerdown", unlock, { passive: true });
  window.addEventListener("keydown", unlock);

  document.addEventListener("pointerover", (event) => {
    if (event.pointerType && event.pointerType !== "mouse") return;
    const control = event.target.closest("button, a");
    if (!control || !inMenuInterface(control)) return;
    const now = performance.now();
    if (now - lastHoverAt < 55) return;
    lastHoverAt = now;
    play(hoverSound, true);
  });

  document.addEventListener("click", (event) => {
    const control = event.target.closest("button, a");
    if (!control || !inMenuInterface(control)) return;
    play(clickSound, true);
  });
}

// ------------------------------------------------------------------ máquina do fliperama (VOLT BLASTER)
// Sons sintetizados, para soarem como o chip de som de um fliperama antigo.

/** Ficha caindo na máquina: "tlin-tlin" metálico. */
export function playCoinSound() {
  chiptune([[988, 0, 0.06], [1319, 0.06, 0.22]], { type: "square", volume: 0.05 });
}

/** Bip de menu (mudar letra das iniciais, aceitar). */
export function playArcadeBlip(high = false) {
  chiptune([[high ? 1175 : 880, 0, 0.05]], { type: "square", volume: 0.04 });
}

/** Glitch apagado: um "pop" que sobe mais a cada glitch da mesma explosão. */
export function playGlitchPop(chain = 1) {
  const base = 440 * 2 ** (Math.min(chain, 5) / 4);
  chiptune([[base, 0, 0.05, base * 2], [base * 1.5, 0.05, 0.08]], { type: "square", volume: 0.05 });
}

/** Fanfarra de NOVO RECORDE. */
export function playRecordFanfare() {
  chiptune([[523, 0, 0.1], [659, 0.1, 0.1], [784, 0.2, 0.1], [1047, 0.3, 0.18], [784, 0.5, 0.08], [1047, 0.6, 0.4]], { type: "square", volume: 0.06 });
  chiptune([[262, 0, 0.3], [392, 0.3, 0.3], [523, 0.6, 0.4]], { type: "triangle", volume: 0.07 });
}

// Música da máquina: um laço curto de chiptune (baixo em triângulo e melodia em onda quadrada).
const ARCADE_BARS = [
  { bass: [110, 110, 165, 110], lead: [440, 523, 659, 523, 587, 523, 440, 392] },
  { bass: [98, 98, 147, 98], lead: [392, 494, 587, 494, 523, 494, 392, 330] },
  { bass: [87, 87, 131, 87], lead: [349, 440, 523, 440, 494, 440, 349, 330] },
  { bass: [82, 82, 123, 98], lead: [330, 392, 494, 587, 659, 587, 494, 392] },
];
let arcadeMusicTimer = 0;
let arcadeBar = 0;
let arcadeTempo = 1;
export function startArcadeMusic() {
  stopArcadeMusic();
  if (cityRequested) stopCityAmbience();
  setMenuMusicActive(false);
  arcadeBar = 0;
  const bar = () => {
    const { bass, lead } = ARCADE_BARS[arcadeBar % ARCADE_BARS.length];
    const beat = 0.2 / arcadeTempo;
    chiptune(bass.map((f, i) => [f, i * beat * 2, beat * 1.8]), { type: "triangle", volume: 0.07 });
    chiptune(lead.map((f, i) => [f, i * beat, beat * 0.8]), { type: "square", volume: 0.022 });
    arcadeBar += 1;
    arcadeMusicTimer = window.setTimeout(bar, beat * 8 * 1000);
  };
  bar();
}
/** Acelera a música (pressa no fim do tempo). */
export function setArcadeMusicTempo(tempo = 1) {
  arcadeTempo = tempo;
}
export function stopArcadeMusic() {
  clearTimeout(arcadeMusicTimer);
  arcadeMusicTimer = 0;
  arcadeTempo = 1;
}
