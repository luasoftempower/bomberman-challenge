// Relógio do mundo: 10 minutos de dia e 10 minutos de noite, sem parar.
// O tempo só passa enquanto o jogador está dentro do mundo da campanha (ilha, Ampéria,
// interiores e missões) com a aba visível, e fica guardado para a próxima visita.

export const DAY_MS = 10 * 60 * 1000;
export const NIGHT_MS = 10 * 60 * 1000;
export const CYCLE_MS = DAY_MS + NIGHT_MS;
// Pôr do sol nos últimos segundos do dia; nascer do sol nos últimos da noite.
export const TWILIGHT_MS = 40 * 1000;

export const CLOCK_KEY = "raivolt-campaign-clock-v1";
const TICK_MS = 1000;
const SAVE_EVERY_MS = 5000;
// Um salto maior que isso é o computador voltando da suspensão, não tempo jogado.
const MAX_STEP_MS = 5000;

const wrap = (ms) => (Number.isFinite(ms) ? ((ms % CYCLE_MS) + CYCLE_MS) % CYCLE_MS : 0);
const smooth = (t) => t * t * (3 - 2 * t);

/**
 * O céu num instante do ciclo:
 * `phase` ("day" ou "night"), `remaining` (ms até a fase trocar), `progress` da fase (0 a 1),
 * `night` (0 = dia claro, 1 = noite fechada) e `dusk` (0 a 1, força da cor do pôr/nascer do sol).
 */
export function skyAt(ms) {
  const time = wrap(ms);
  const isDay = time < DAY_MS;
  const length = isDay ? DAY_MS : NIGHT_MS;
  const inPhase = isDay ? time : time - DAY_MS;
  const remaining = length - inPhase;
  const turn = remaining < TWILIGHT_MS ? smooth(1 - remaining / TWILIGHT_MS) : 0;
  return {
    phase: isDay ? "day" : "night",
    remaining,
    progress: inPhase / length,
    night: isDay ? turn : 1 - turn,
    dusk: Math.sin(turn * Math.PI),
  };
}

/** Tempo que falta, em m:ss. */
export function formatRemaining(ms) {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

let elapsed = 0;
let lastTick = null;
let savedAt = 0;
let isRunning = () => false;

function save(now) {
  savedAt = now;
  try {
    localStorage.setItem(CLOCK_KEY, String(Math.round(elapsed)));
  } catch {
    // Sem armazenamento: o relógio continua valendo só nesta visita.
  }
}

function advance() {
  if (lastTick === null) return;
  const now = performance.now();
  const step = Math.min(now - lastTick, MAX_STEP_MS);
  lastTick = now;
  if (!isRunning()) return;
  elapsed = wrap(elapsed + step);
  if (now - savedAt >= SAVE_EVERY_MS) save(now);
}

/** O céu agora. */
export function currentSky() {
  advance();
  return skyAt(elapsed);
}

/** Liga o relógio. `running()` diz se o jogador está dentro do mundo da campanha. */
export function startDayClock(running) {
  try {
    elapsed = wrap(Number(localStorage.getItem(CLOCK_KEY)));
  } catch {
    elapsed = 0;
  }
  isRunning = () => !document.hidden && running();
  lastTick = performance.now();
  setInterval(advance, TICK_MS);
  document.addEventListener("visibilitychange", () => {
    // O tempo com a aba escondida não conta.
    lastTick = performance.now();
    if (document.hidden) save(lastTick);
  });
  window.addEventListener("pagehide", () => { advance(); save(performance.now()); });
}

/** Pula para o começo da noite (atalho para testar o que só acontece no escuro). */
export function skipToNight() {
  try {
    localStorage.setItem(CLOCK_KEY, String(DAY_MS));
  } catch {
    // Sem armazenamento: só o relógio desta visita muda.
  }
  elapsed = DAY_MS;
}

/** Volta para o começo do primeiro dia (ao apagar o progresso). */
export function resetDayClock() {
  elapsed = 0;
  try {
    localStorage.removeItem(CLOCK_KEY);
  } catch {
    // Sem acesso ao armazenamento: o relógio em memória já foi zerado.
  }
}
