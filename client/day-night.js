// Dia e noite na tela: passa o céu do relógio (day-clock.js) para o CSS do mapa
// e atualiza o mostrador com o sol ou a lua.
import { currentSky, formatRemaining } from "./day-clock.js";

const STEPS = 100; // o mapa só é repintado quando a luz muda de verdade
const BAR_CELLS = 10;

/** Prepara o céu de um mapa montado. Devolve a função que o mapa chama a cada quadro. */
export function mountSky(root) {
  const atlas = root.querySelector(".stage-atlas");
  const clock = root.querySelector("#day-clock");
  const time = clock?.querySelector("[data-clock-time]");
  let lastLight = "";
  let lastTime = "";
  const update = () => {
    const sky = currentSky();
    const night = Math.round(sky.night * STEPS) / STEPS;
    const dusk = Math.round(sky.dusk * STEPS) / STEPS;
    const light = `${night}:${dusk}`;
    if (atlas && light !== lastLight) {
      lastLight = light;
      atlas.style.setProperty("--night", String(night));
      atlas.style.setProperty("--dusk", String(dusk));
      atlas.dataset.sky = night === 0 ? "day" : night === 1 ? "night" : "twilight";
    }
    const label = formatRemaining(sky.remaining);
    if (clock && label !== lastTime) {
      lastTime = label;
      clock.dataset.phase = sky.phase;
      time.textContent = label;
      clock.style.setProperty("--cells", String(Math.ceil((1 - sky.progress) * BAR_CELLS)));
    }
  };
  update();
  return update;
}
