// Ampéria depois da conversa com a cientista: missões, lojas e preços.
// Só dados (sem DOM), para que o mapa, as lojas, o progresso e os testes usem
// exatamente os mesmos números. As posições são em tiles do mapa da cidade
// (city-map.js, 100×75 tiles).

/** Moedas que a Dra. Íris entrega junto com o mapa, para as primeiras compras. */
export const SCIENTIST_STIPEND = 200;

/** Preço de cada vida extra e quantas dá para guardar de uma vez. */
export const LIFE_PRICES = Object.freeze([150, 300]); // preço da 2ª e da 3ª vida (a última é mais cara)
export const MAX_EXTRA_LIVES = LIFE_PRICES.length; // com a vida base, no máximo 3

/** Casas de habilidade equipada no inventário. */
export const ABILITY_SLOTS = 3;

/**
 * Habilidades do modo Overdrive à venda nas lojas da cidade. `shop` diz em qual
 * loja cada uma é vendida; `power` é o mesmo tipo de poder da simulação.
 */
export const CITY_ABILITIES = Object.freeze([
  { id: "fire", shop: "battery", price: 120 },
  { id: "bomb", shop: "battery", price: 140 },
  { id: "remote", shop: "battery", price: 260 },
  { id: "fullFire", shop: "battery", price: 420 },
  { id: "speed", shop: "market", price: 110 },
  { id: "kick", shop: "market", price: 170 },
  { id: "glove", shop: "market", price: 220 },
  { id: "bombPass", shop: "market", price: 240 },
  { id: "blockPass", shop: "market", price: 300 },
  { id: "suit", shop: "market", price: 280 },
]);

export const abilityById = (id) => CITY_ABILITIES.find((ability) => ability.id === id) || null;

/**
 * Lojas: a Loja de Baterias e o Mercado Volt vendem habilidades; o Centro de
 * Recarga vende vidas. `building` é o id do prédio em CITY_BUILDINGS.
 */
export const CITY_SHOPS = Object.freeze([
  { id: "battery", building: "battery", sells: "abilities", x: 38.5, y: 36.6 },
  { id: "market", building: "market", sells: "abilities", x: 61.2, y: 36.6 },
  { id: "recharge", building: "recharge", sells: "lives", x: 29, y: 36.6 },
]);

/** O laboratório da Dra. Íris (onde a história começa). */
export const CITY_LAB = Object.freeze({ id: "lab", building: "lab", x: 76.6, y: 36.6 });

/**
 * Missões. As principais seguem a história contra o magnata Ozzo Krant e dão
 * bem mais moedas; as secundárias são pedidos dos moradores.
 * (PLAYABLE_QUESTS diz quais já têm fase; as outras ainda são só o lugar no mapa.)
 */
export const CITY_QUESTS = Object.freeze([
  { id: "main-1", type: "main", order: 1, reward: 300, x: 11.5, y: 17.2 },  // Usina Raivolt
  { id: "main-2", type: "main", order: 2, reward: 350, x: 76.6, y: 49.4 },  // Armazém do porto
  { id: "main-3", type: "main", order: 3, reward: 400, x: 56, y: 17.2 },    // Torre Ampéria
  { id: "main-4", type: "main", order: 4, reward: 450, x: 45, y: 45.4 },    // Praça da Grande Bobina
  { id: "main-5", type: "main", order: 5, reward: 500, x: 76.1, y: 66.2 },  // Fábrica de drones (armazém sul)
  { id: "main-6", type: "main", order: 6, reward: 800, x: 73.2, y: 17.2 },  // Torre Krant (chefe)
  { id: "side-1", type: "side", order: 1, reward: 90, x: 31.7, y: 45.4 },   // Lago do parque
  { id: "side-2", type: "side", order: 2, reward: 100, x: 57, y: 53.2 },    // Feira
  { id: "side-3", type: "side", order: 3, reward: 110, x: 53.2, y: 37.2 },  // Fliperama Volt
  { id: "side-4", type: "side", order: 4, reward: 120, x: 8.6, y: 29.2 },   // Casas do oeste
  { id: "side-5", type: "side", order: 5, reward: 130, x: 89, y: 40 },      // Cais
  { id: "side-6", type: "side", order: 6, reward: 150, x: 33.6, y: 66.2 },  // Casas do sul
]);

/** Missões que já têm fase jogável (as outras ainda são só o lugar no mapa). */
export const PLAYABLE_QUESTS = Object.freeze(["main-1", "main-2", "main-3", "main-4", "main-5", "main-6", "side-1", "side-2", "side-3", "side-4", "side-5", "side-6"]);

export const questById = (id) => CITY_QUESTS.find((quest) => quest.id === id) || null;

/** A missão principal que vem logo antes desta (null para a primeira e para as secundárias). */
export function previousMainQuest(id) {
  const quest = questById(id);
  if (quest?.type !== "main") return null;
  return CITY_QUESTS.find((other) => other.type === "main" && other.order === quest.order - 1) || null;
}

/**
 * As missões principais são feitas em ordem: cada uma só abre com a anterior concluída.
 * As secundárias estão sempre abertas. Toda missão principal deve passar por aqui antes de começar.
 */
export function isQuestUnlocked(id, progress) {
  if (!questById(id)) return false;
  const previous = previousMainQuest(id);
  return !previous || progress.questsDone.includes(previous.id);
}

/**
 * Fliperama Volt (missão "Recorde Impossível"): a ficha custa 10 moedas na máquina de
 * fichas e vale uma partida (3 vidas) do VOLT BLASTER. O Pipo, o garoto do fliperama,
 * desafia o jogador a passar do recorde dele.
 */
export const ARCADE_TOKEN_PRICE = 10;
export const MAX_ARCADE_TOKENS = 9;
export const ARCADE_RECORD = 15000;
/** Tabela de recordes que já vem na máquina (o Pipo no topo). */
export const ARCADE_DEFAULT_SCORES = Object.freeze([
  { name: "PIP", score: ARCADE_RECORD },
  { name: "ZAP", score: 11200 },
  { name: "IRS", score: 8600 },
  { name: "TOB", score: 5400 },
  { name: "OZK", score: 2100 },
]);
