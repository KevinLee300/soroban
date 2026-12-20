// 一起守城堡（塔防＋倖存者）的戰場模擬。純邏輯，不碰 DOM，可以用 node --test 測試平衡。
// 座標：x 從 0 到 1（左到右），y 從 0 到 aspect（上到下）。城堡在正中間。
// 玩家 0 的砲塔在城堡左邊，玩家 1 的在右邊。怪物從上、下兩邊一直湧進來，往城堡走。
// 答對就追擊，集滿 3 格能量可手動放大絕招。每答對 2 題選一次升級
// （攻擊力、攻擊速度、學會新武器、武器升級）。

export const STAGES = [
  { monster: "slime", name: "果凍怪", count: 22, hp: 3, speed: 0.05, every: 1.1, boss: 30 },
  { monster: "bat", name: "蝙蝠怪", count: 28, hp: 5, speed: 0.07, every: 0.95, boss: 50 },
  { monster: "ghost", name: "小幽靈", count: 34, hp: 8, speed: 0.06, every: 0.85, boss: 80 },
  { monster: "rock", name: "石頭怪", count: 42, hp: 20, speed: 0.045, every: 0.75, boss: 180 },
  { monster: "dragon", name: "大魔王小火龍", count: 52, hp: 26, speed: 0.055, every: 0.6, boss: 320 },
  { monster: "mushroom", name: "蘑菇森林", guests: ["slime", "bat"], ground: "#C4DFAD", count: 46, hp: 31, speed: 0.062, every: 0.65, boss: 450, gear: 4 },
  { monster: "crystal", name: "水晶洞窟", guests: ["rock", "ghost"], ground: "#C7CBE5", count: 50, hp: 38, speed: 0.065, every: 0.58, boss: 560, gear: 5 },
  { monster: "bee", name: "蜂蜜山谷", guests: ["mushroom", "crystal"], ground: "#F1DCA1", count: 56, hp: 44, speed: 0.073, every: 0.54, boss: 700, gear: 6 },
  { monster: "puffer", name: "泡泡海灣", hint: "泡泡能擋第一擊，快用連射！", guests: ["bee", "ghost"], ground: "#89DEE1", count: 52, hp: 48, speed: 0.066, every: 0.58, boss: 830, gear: 5, charge: true },
  { monster: "owl", name: "雷鳴雲城", hint: "黃圈會衝刺，飛毛兔半血會加速！", guests: ["hare", "puffer"], ground: "#B4BDF4", count: 56, hp: 55, speed: 0.068, every: 0.55, boss: 940, gear: 6, charge: true },
  { monster: "ember", name: "熔岩火山", hint: "火團會分裂，盾甲蟹能擋兩下！", guests: ["crab", "mushroom"], ground: "#FFC59E", count: 48, hp: 58, speed: 0.063, every: 0.62, boss: 1060, gear: 6, charge: true },
  { monster: "moon", name: "月蝕星宮", hint: "魔王半血會召喚援軍，準備合招！", guests: ["owl", "ember"], ground: "#43377D", count: 60, hp: 65, speed: 0.069, every: 0.54, boss: 1350, gear: 7, charge: true },
  { monster: "cactus", name: "金砂峽谷", bossKind: "scorpion", bossName: "金甲蠍王",
    hint: "仙人掌有硬刺！蠍王半血會舉盾，快用連射破盾。", guests: ["hare", "crystal"],
    ground: "#F7D498", count: 60, hp: 70, speed: 0.069, every: 0.55, boss: 1460, gear: 8, charge: true },
  { monster: "jelly", name: "水母燈海", bossKind: "kraken", bossName: "深海章魚王",
    hint: "水母有泡泡。章魚王會叫來水母，用爆裂彈一起打！", guests: ["crab", "puffer"],
    ground: "#4484AC", count: 64, hp: 73, speed: 0.07, every: 0.54, boss: 1580, gear: 8, charge: true },
  { monster: "acorn", name: "楓葉祕林", bossKind: "stag", bossName: "古樹鹿王",
    hint: "橡果跑得快，鹿王會補血。用藤蔓纏住牠們！", guests: ["mushroom", "bee"],
    ground: "#BFD89C", count: 64, hp: 82, speed: 0.072, every: 0.53, boss: 1720, gear: 9, charge: true },
  { monster: "cog", name: "時光鐘塔", bossKind: "titan", bossName: "發條巨神",
    hint: "齒輪有護盾。巨神會衝刺兩次，用冰封擋住牠！", guests: ["owl", "acorn"],
    ground: "#7776AB", count: 68, hp: 90, speed: 0.074, every: 0.52, boss: 2050, gear: 10, charge: true },
];
const TRAITS = {
  cactus: { speed: 0.89, hp: 1.18 },
  acorn: { speed: 1.32, hp: 0.74 },
  hare: { speed: 1.05, hp: 0.85 },
  crab: { speed: 0.8, hp: 1.25 },
  bat: { speed: 1.25, hp: 0.75 },
  ghost: { speed: 1.1, hp: 0.9 },
  rock: { speed: 0.75, hp: 1.45 },
  mushroom: { speed: 0.85, hp: 1.25 },
  crystal: { speed: 0.78, hp: 1.5 },
  bee: { speed: 1.25, hp: 0.7 },
};
export const CASTLE_HP = 10;
export const BATTLE_PACE = 0.9; // 讓孩子有時間重試和看砲塔出招
export const PER_UPGRADE = 2;   // 答對幾題換一次升級
const REACH = 0.07;             // 怪物離城堡這麼近就算打到城堡
const SPECIAL_DMG = 4;          // 答對時的追擊
export const ENERGY_MAX = 3;
export const MAX_WLV = 5;

// 武器等級 1–5
export const WEAPONS = {
  arrow: { name: "弓箭", desc: "射最近的怪物，升級會一次射好幾支", rate: 1.1, dmg: 1 },
  laser: { name: "雷射光", desc: "一條光穿過整排怪物", rate: 0.45, dmg: 1.2 },
  wave: { name: "衝擊波", desc: "城堡周圍一圈全部打到", rate: 0.3, dmg: 1.5 },
  bolt: { name: "閃電", desc: "電一隻，再跳到旁邊的怪物", rate: 0.6, dmg: 1.4 },
  ice: { name: "冰凍", desc: "怪物被打到會變慢", rate: 0.8, dmg: 0.5 },
  bomb: { name: "爆裂彈", desc: "炸開一群怪，升級炸得更遠", rate: 0.47, dmg: 2.3 },
  vine: { name: "藤蔓", desc: "纏住怪物，讓牠停下來", rate: 0.42, dmg: 1.4 },
  star: { name: "追星箭", desc: "追打血量最多的怪物", rate: 0.56, dmg: 3.5 },
};
export const WEAPON_IDS = Object.keys(WEAPONS);

// 主武器滿級，同一座砲塔學會搭檔就進化。兩種武器都保留。
export const EVOLUTIONS = {
  arrow: { partner: "bomb", name: "爆裂箭", desc: "每支箭都能炸到旁邊的怪" },
  laser: { partner: "star", name: "星河光砲", desc: "光束變寬，威力加倍" },
  wave: { partner: "ice", name: "寒冰浪", desc: "震到的怪物會變慢" },
  bolt: { partner: "ice", name: "冰封閃電", desc: "閃電跳到哪裡就凍住哪裡" },
  ice: { partner: "arrow", name: "冰晶箭雨", desc: "冰箭射向全場怪物" },
  bomb: { partner: "bolt", name: "雷爆彈", desc: "爆炸後再電兩隻怪" },
  vine: { partner: "wave", name: "大地荊棘", desc: "連城堡周圍的怪也一起纏住" },
  star: { partner: "laser", name: "雙子流星", desc: "連射兩顆星，追打最強的怪" },
};
export function evolution(weapons, w) {
  const e = EVOLUTIONS[w];
  return weapons[w] === MAX_WLV && weapons[e.partner] ? e : null;
}

export const BONUSES = {
  coins: { name: "金幣雨", icon: "🪙", count: 3, hint: "各撿 3 枚加 1 格能量。撿光送護盾！" },
  rainbow: { name: "彩虹加速", icon: "🌈", count: 1, hint: "點彩虹！每人幫全隊加速 4 秒。" },
  heart: { name: "愛心泉水", icon: "💗", count: 1, hint: "點愛心補血。血滿就送護盾！" },
};

export const TEAM_SKILLS = {
  meteor: { name: "流星雨", icon: "☄", desc: "流星追打最靠近城堡的三隻怪。" },
  frost: { name: "極光冰封", icon: "❄", desc: "凍住場上所有怪物兩秒。" },
  ward: { name: "守護星盾", icon: "⬡", desc: "擋住下一次撞擊，魔王也擋得住！" },
  vortex: { name: "雙星旋風", icon: "✦", desc: "雙色旋風打退全場怪物，魔王也會後退！" },
};

// 火、冰、雷兩兩組合。只用本關的答題數，避免沿用上關保留的合招星星。
export const DRAGONS = {
  FF: { name: "熔岩龍", desc: "重擊最近一隻", color: "#fb6b43", sound: "meteor" },
  II: { name: "雪花龍", desc: "冰封三隻怪", color: "#43ccea", sound: "ice" },
  TT: { name: "閃電龍", desc: "電擊五隻怪", color: "#ffc534", sound: "bolt" },
  FI: { name: "彩虹龍", desc: "攻擊並補一顆心", color: "#ed7fb8", sound: "ward" },
  FT: { name: "烈日龍", desc: "炸開一群怪", color: "#ff9635", sound: "wave" },
  IT: { name: "星雲龍", desc: "全場打擊減速", color: "#b291fa", sound: "frost" },
};
export const dragonKey = (a, b) => [a, b].sort().join("");

export function setEgg(b, a, c) {
  const key = dragonKey(a, c);
  if (b.state !== "play" || b.egg || !/^[FIT]$/.test(a) || !/^[FIT]$/.test(c)) return false;
  b.egg = { key, answers: [0, 0], level: 0, cd: 0, healed: false };
  return true;
}

function feedDragon(b, p) {
  const egg = b.egg;
  if (!egg) return;
  egg.answers[p]++;
  const level = Math.min(3, ...egg.answers);
  if (level === egg.level) return;
  egg.level = level;
  egg.cd = 0;
  b.events.push({ type: "hatch", key: egg.key, level });
}

function breathe(b, dt) {
  const egg = b.egg;
  if (!egg?.level) return;
  egg.cd = Math.max(0, egg.cd - dt);
  if (egg.cd || !b.monsters.length) return;
  const targets = byDanger(b).filter(m => m.y >= 0 && m.y <= b.aspect);
  if (!targets.length) return;
  const { key, level } = egg, first = targets[0];
  const power = (2 + b.stage) * (1 + (level - 1) * 0.3);
  let hits = [first], scale = 1;
  switch (key) {
    case "FF": scale = 2.5; break;
    case "II": hits = targets.slice(0, 3); scale = 0.6; break;
    case "TT": hits = targets.slice(0, 5); break;
    case "FI":
      // 一關至多補一次，滿血時把治療留到受傷後。
      if (!egg.healed && b.castle < CASTLE_HP) {
        b.castle++; egg.healed = true;
        b.events.push({ type: "heal" });
      }
      break;
    case "FT": hits = targets.filter(m => dist(m, first) <= 0.21); scale = 1.5; break;
    case "IT": hits = targets; scale = 0.5; break;
  }
  egg.cd = 4;
  b.events.push({ type: "breath", key, hits: hits.map(({x, y}) => ({x, y})) });
  for (const m of hits) {
    if (key === "II") m.frozen = Math.max(m.frozen || 0, 1.4);
    if (key === "IT") m.slow = Math.max(m.slow, 2);
    damage(b, m, power * scale, null, key);
  }
}

// 這座砲塔現在的能力（給畫面顯示，也給模擬用）
export const dmgMult = (t) => 1 + 0.4 * t.atk;
export const rateMult = (t) => 1 + 0.25 * t.spd;

export function createBattle({ aspect = 1, stage = 0, rng = Math.random, skill = "meteor" } = {}) {
  // 直接開後面的新關時，補上途中本來可以拿到的升級。
  const gear = STAGES[stage].gear;
  const turrets = [0, 1].map((p) => ({
    p, x: p ? 0.62 : 0.38, y: aspect / 2, energy: 0,
    weapons: gear ? { arrow: 3, wave: 2, [p ? "laser" : "ice"]: 2 } : { arrow: 1 },
    charged: !STAGES[stage].charge, cd: { arrow: 0.3 }, atk: gear ?? 0, spd: gear ?? 0, correct: 0, picks: 0, offer: null,
  }));
  return {
    aspect, rng, stage, t: 0, castle: CASTLE_HP, monsters: [], nextId: 1, spawned: 0, spawnT: 1, bossOut: false,
    state: "play", // play 進行中、clear 這關打完、win 全部打完、lose 城堡被打倒
    // 前兩欄是個人，最後一欄是合招和龍息。換關時繼續累計。
    scores: Array.from({ length: 3 }, () => ({ damage: 0, kills: 0 })),
    turrets, skill, egg: null, stars: [false, false], shield: false, casts: 0,
    relay: null, combos: 0, haste: 0, bonus: null, lastBonus: null, bonusPlayed: false,
    events: [],
  };
}

// 新關有近身分裂、衝刺，加長的戰場只補回部分速度，讓橫放平板仍有反應時間。
export const fieldSpeed = (b) => 1 + Math.max(0, b.aspect / 0.75 - 1) * (STAGES[b.stage].charge ? 0.65 : 1);
export const castlePos = (b) => ({ x: 0.5, y: b.aspect / 2 });
const dist = (a, c) => Math.hypot(a.x - c.x, a.y - c.y);
const alive = (b) => b.monsters.filter((m) => m.hp > 0);

function spawn(b, boss = false) {
  const s = STAGES[b.stage], top = b.rng() < 0.5, x = 0.06 + b.rng() * 0.88;
  const margin = s.charge ? 0 : 0.03;
  const slot = b.spawned % 4;
  const kind = boss ? s.bossKind ?? s.monster : s.guests && slot >= 2 ? s.guests[slot - 2] : s.monster;
  const traits = !boss && s.guests ? TRAITS[kind] : null;
  const hp = boss ? s.boss : Math.round(s.hp * (traits?.hp ?? 1));
  b.monsters.push({
    id: b.nextId++, kind, boss, x, y: top ? -margin : b.aspect + margin,
    bubble: ["puffer", "crab", "jelly", "cog"].includes(kind),
    extraShell: kind === "crab",
    hp, max: hp, speed: s.speed * (boss ? 0.55 : 0.85 + b.rng() * 0.3) * (traits?.speed ?? 1), wob: b.rng() * 6, slow: 0,
  });
  b.events.push({ type: "spawn", boss });
}

// 由近到遠：最靠近城堡的怪物最危險。有指定砲塔時，先打自己那一半（左邊或右邊）的怪物，自己那邊沒有才去幫忙
export const mySide = (m, p) => (p === 0 ? m.x < 0.5 : m.x >= 0.5);
function byDanger(b, p) {
  const c = castlePos(b);
  return alive(b).sort((m, n) => (p === undefined ? 0 : (mySide(n, p) ? 1 : 0) - (mySide(m, p) ? 1 : 0)) || dist(m, c) - dist(n, c));
}

// 援軍不計入出怪進度，但要全部清掉才能過關。離城太近的火星留一段反應距離。
function reinforcements(b, m, eclipse) {
  const c = castlePos(b), n = eclipse ? 4 : 2;
  const angle = Math.atan2(m.y - c.y, m.x - c.x);
  const r = eclipse ? 0.36 : Math.max(0.14 + 0.06 * (b.speedK || 1), dist(m, c));
  const hp = Math.ceil(STAGES[b.stage].hp * (eclipse ? 0.75 : 0.2));
  for (let i = 0; i < n; i++) {
    const a = angle + (eclipse ? i * Math.PI / 2 : i ? 0.19 : -0.19);
    const x = Math.max(0.03, Math.min(0.97, c.x + r * Math.cos(a)));
    const y = Math.max(0.03, Math.min(b.aspect - 0.03, c.y + r * Math.sin(a)));
    b.monsters.push({ id:b.nextId++, kind:eclipse ? "moon" : "ember", small:true, boss:false,
      x, y, hp, max:hp, speed:STAGES[b.stage].speed * 1.15, wob:a, slow:0 });
    b.events.push({ type:eclipse ? "portal" : "spark", x, y });
  }
}

// 魔王的招式只在越過血量門檻時發動一次，回血後也不會重複觸發。
function bossMove(b, m) {
  const phase = m.phase || 0;
  if (m.kind === "titan") {
    if (phase >= 2 || m.hp > m.max * (phase ? 0.3 : 0.7)) return;
    // 連續重擊可能在第一趟衝刺前就打到三成血，第二趟留到衝完再蓄力。
    if (m.charge > 0 || m.dash > 0) return;
    m.charge = 1;
  } else {
    if (phase || m.hp > m.max / 2) return;
    if (m.kind === "scorpion") {
      m.bubble = m.extraShell = true;
    } else if (m.kind === "kraken") {
      for (const x of [0.18, 0.82]) {
        for (const y of [0, b.aspect]) {
          const st = STAGES[b.stage];
          const hp = Math.ceil(st.hp / 2);
          b.monsters.push({ id: b.nextId++, kind: "jelly", x, y, hp, max: hp, speed: st.speed, wob: 0, slow: 0, bubble: true });
          b.events.push({ type: "portal", x, y });
        }
      }
    } else if (m.kind === "stag") {
      m.hp = Math.min(m.max, m.hp + Math.round(m.max * 0.15));
    } else return;
  }
  m.phase = phase + 1;
  b.events.push({ type: "bossMove", kind: m.kind, x: m.x, y: m.y });
}

function damage(b, m, dmg, by, weapon) {
  if (m.hp <= 0) return;
  if (m.bubble) {
    m.bubble = !!m.extraShell;
    m.extraShell = false;
    b.events.push({ type:"pop", x:m.x, y:m.y });
    return;
  }
  const score = b.scores[by ?? 2];
  score.damage += Math.min(m.hp, dmg);
  m.hp -= dmg;
  if (m.hp <= 0) score.kills++;
  else if (m.boss) bossMove(b, m);
  if (m.kind === "hare" && m.hp > 0 && m.hp <= m.max / 2 && !m.sprinting) {
    m.sprinting = true;
    m.speed *= 1.6;
    b.events.push({ type: "dash", x: m.x, y: m.y });
  }
  if (m.kind === "ember" && !m.small && m.hp <= 0) reinforcements(b, m, false);
  if (m.kind === "moon" && m.boss && !m.summoned && m.hp <= m.max / 2) {
    m.summoned = true;
    reinforcements(b, m, true);
  }
  b.events.push({ type: "hit", id: m.id, x: m.x, y: m.y, by, weapon });
  if (m.hp <= 0) b.events.push({ type: "kill", id: m.id, x: m.x, y: m.y, boss: m.boss, kind: m.kind, by });
}

function castTogether(b) {
  if (!b.stars[0] || !b.stars[1]) return;
  if (b.skill === "ward") {
    if (b.shield) return;
    b.shield = true;
  } else {
    const targets = byDanger(b).filter(m => m.y >= 0 && m.y <= b.aspect);
    if (!targets.length) return; // 留著兩顆星，等怪物走進畫面。
    if (b.skill === "meteor") {
      for (const m of targets.slice(0, 3)) {
        b.events.push({ type: "meteor", x: m.x, y: m.y });
        damage(b, m, 5 + b.stage * 2, null, "meteor");
      }
    } else if (b.skill === "vortex") {
      const c = castlePos(b);
      for (const m of targets) {
        const d = dist(m, c);
        const push = m.boss ? 0.045 : 0.12;
        m.x = Math.min(0.99, Math.max(0.01, m.x + (d ? (m.x-c.x)/d : 1) * push));
        m.y = Math.min(b.aspect, Math.max(0, m.y + (d ? (m.y-c.y)/d : 0) * push));
        damage(b, m, 2 + b.stage, null, "vortex");
      }
    } else {
      for (const m of targets) m.frozen = 2;
    }
  }
  b.stars.fill(false);
  b.casts++;
  b.events.push({ type: "team", skill: b.skill });
}

// 使用戰場時間，暫停時不會錯過接力。
export function relaySeconds(b, p) {
  if (!b.relay || b.relay.p === p) return 0;
  return Math.max(0, Math.ceil((b.relay.until - b.t) / BATTLE_PACE));
}

export function ultimate(b, p) {
  const t = b.turrets[p], combo = relaySeconds(b, p) > 0;
  if (b.state !== "play" || b.bonus || t.energy < ENERGY_MAX) return false;
  const targets = alive(b).filter(m => m.y >= 0 && m.y <= b.aspect);
  if (!targets.length && !combo) return false;
  t.energy = 0;
  b.relay = combo ? null : { p, until: b.t + 3 * BATTLE_PACE };
  if (combo) { b.combos++; b.shield = true; }
  for (const m of targets) {
    damage(b, m, (8 + b.stage * 3) * (combo ? 2 : 1), combo ? null : p, "ultimate");
  }
  b.monsters = alive(b);
  b.events.push({ type: "ultimate", p, combo });
  return true;
}

// 每關中場抽一次，避免連續兩關相同。獨立抽籤，不改動出怪順序。
export function startBonus(b, rng = Math.random) {
  if (b.state !== "play" || b.bonusPlayed || b.spawned < STAGES[b.stage].count / 2 || b.relay?.until > b.t) return false;
  const pool = Object.keys(BONUSES).filter(id => id !== b.lastBonus);
  const id = pool[Math.floor(rng() * pool.length)];
  b.lastBonus = id;
  b.bonusPlayed = true;
  b.bonus = { id, taps: [[], []] };
  return true;
}

export function collectBonus(b, p, i) {
  if (!b.bonus || b.state !== "play") return false;
  const { id, taps } = b.bonus, count = BONUSES[id].count;
  if (!Number.isInteger(i) || i < 0 || i >= count || taps[p].includes(i)) return false;
  taps[p].push(i);
  if (id === "rainbow") b.haste += 4 * BATTLE_PACE;
  if (id === "heart") {
    if (b.castle < CASTLE_HP) b.castle++;
    else b.shield = true;
  }
  if (id === "coins" && taps[p].length === count) {
    const t = b.turrets[p];
    t.energy = Math.min(ENERGY_MAX, t.energy + 1);
    if (taps[1-p].length === count) b.shield = true;
  }
  return true;
}

// 一座砲塔的一種武器射一次
function fire(b, t, w) {
  const lv = t.weapons[w], d = WEAPONS[w].dmg * dmgMult(t) * (t.charged ? 1 : 0.5), list = byDanger(b, t.p);
  if (!list.length) return false;
  const c = castlePos(b), evo = evolution(t.weapons, w);
  if (w === "arrow") {
    for (const m of list.slice(0, lv)) {
      b.events.push({ type: "arrow", p: t.p, x1: t.x, y1: t.y, x2: m.x, y2: m.y });
      damage(b, m, d, t.p, w);
      if (evo) {
        b.events.push({ type: "spark", x: m.x, y: m.y });
        for (const n of list) if (n !== m && dist(n, m) <= 0.09) damage(b, n, d * 0.5, t.p, w);
      }
    }
  } else if (w === "laser") {
    // 從砲塔射向最危險的怪物，一直延伸到畫面外，線附近的都打到
    const m = list[0], dx = m.x - t.x, dy = m.y - t.y, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len, width = evo ? 0.13 : 0.035 + 0.008 * lv;
    for (const n of list) {
      const px = n.x - t.x, py = n.y - t.y, along = px * ux + py * uy, off = Math.abs(px * uy - py * ux);
      if (along > 0 && off < width) damage(b, n, d * (1 + 0.5 * (lv - 1)) * (evo ? 2 : 1), t.p, w);
    }
    b.events.push({ type: "laser", p: t.p, x1: t.x, y1: t.y, x2: t.x + ux * 2, y2: t.y + uy * 2, width });
  } else if (w === "wave") {
    const r = 0.2 + 0.05 * lv;
    for (const n of list) if (dist(n, c) < r) {
      if (evo) n.slow = 3;
      damage(b, n, d * (1 + 0.4 * (lv - 1)), t.p, w);
    }
    b.events.push({ type: "wave", p: t.p, x: c.x, y: c.y, r });
  } else if (w === "bolt") {
    let cur = list[0], from = { x: t.x, y: t.y };
    const hitIds = new Set();
    for (let k = 0; k < 2 + lv && cur; k++) {
      b.events.push({ type: "bolt", p: t.p, x1: from.x, y1: from.y, x2: cur.x, y2: cur.y });
      if (evo) cur.frozen = Math.max(cur.frozen || 0, cur.boss ? 0.25 : 0.7);
      damage(b, cur, d * (1 + 0.3 * (lv - 1)), t.p, w);
      hitIds.add(cur.id); from = cur;
      cur = list.filter((n) => !hitIds.has(n.id) && n.hp > 0 && dist(n, from) < 0.25).sort((m, n) => dist(m, from) - dist(n, from))[0];
    }
  } else if (w === "bomb") {
    const target = list[0], r = 0.1 + lv * 0.025;
    b.events.push({ type: w, p: t.p, x1: t.x, y1: t.y, x2: target.x, y2: target.y, r });
    for (const m of list) if (dist(m, target) <= r) damage(b, m, d * (1 + 0.32 * (lv - 1)), t.p, w);
    if (evo) for (const m of list.filter(n => n !== target && n.hp > 0).slice(0, 2)) {
      b.events.push({ type: "bolt", p: t.p, x1: target.x, y1: target.y, x2: m.x, y2: m.y });
      damage(b, m, d, t.p, w);
    }
  } else if (w === "vine") {
    for (const m of list.filter((n, i) => i < Math.ceil(lv / 2) || (evo && dist(n, c) < 0.35))) {
      m.root = Math.max(m.root || 0, (0.45 + 0.09 * lv) * (m.boss ? 0.4 : 1));
      b.events.push({ type: w, p: t.p, x1: t.x, y1: t.y, x2: m.x, y2: m.y });
      damage(b, m, d * (1 + 0.4 * (lv - 1)), t.p, w);
    }
  } else if (w === "star") {
    for (let i = 0; i < (evo ? 2 : 1); i++) {
      const target = list.reduce((a, m) => m.hp > a.hp ? m : a);
      if (target.hp <= 0) break;
      b.events.push({ type: w, p: t.p, x1: t.x, y1: t.y + i * 0.05, x2: target.x, y2: target.y });
      damage(b, target, d * (1 + 0.55 * (lv - 1)), t.p, w);
    }
  } else if (w === "ice") {
    for (const m of evo ? list : list.slice(0, lv + 1)) { m.slow = Math.max(m.slow || 0, 2.5); b.events.push({ type: "ice", p: t.p, x1: t.x, y1: t.y, x2: m.x, y2: m.y }); damage(b, m, d, t.p, w); }
  }
  return true;
}

// 前進 dt 秒
export function step(b, dt) {
  if (b.state !== "play" || b.bonus) return b;
  b.t += dt;
  const s = STAGES[b.stage], c = castlePos(b);
  // 出怪：一陣一陣出（有時候一次 2–3 隻），全部出完再出魔王
  b.spawnT -= dt;
  if (b.spawned < s.count && b.spawnT <= 0) {
    const group = Math.min(s.count - b.spawned, b.rng() < 0.25 ? 3 : b.rng() < 0.4 ? 2 : 1);
    for (let k = 0; k < group; k++) { spawn(b); b.spawned++; }
    b.spawnT = s.every * group * (0.7 + b.rng() * 0.6);
  } else if (b.spawned >= s.count && !b.bossOut && b.spawnT <= 0) { spawn(b, true); b.bossOut = true; }
  castTogether(b);
  breathe(b, dt);
  // 怪物往城堡走（被冰凍的走一半速度）
  for (const m of b.monsters) {
    if (m.hp <= 0) continue;
    if (m.root > 0 || m.frozen > 0) {
      if (m.root > 0) m.root -= dt;
      if (m.frozen > 0) m.frozen -= dt;
      continue;
    }
    const d = dist(m, c);
    if (d <= REACH) {
      m.hp = 0;
      if (b.shield) {
        b.shield = false;
        b.events.push({ type: "block", x: m.x, y: m.y });
        continue;
      }
      b.castle = Math.max(0, b.castle - (m.boss ? 3 : 1));
      b.events.push({ type: "castle", x: m.x, y: m.y, boss: m.boss });
      continue;
    }
    if (m.slow > 0) m.slow -= dt;
    if (m.kind === "titan" && m.phase === 1 && m.hp <= m.max * 0.3) bossMove(b, m);
    if (m.kind === "owl" && d <= 0.32 && m.charge === undefined) m.charge = 0.75;
    if (m.charge > 0) {
      m.charge -= dt;
      if (m.charge <= 0) {
        m.dash = 0.65;
        b.events.push({ type:"dash", x:m.x, y:m.y });
      }
      continue;
    }
    const rush = m.dash > 0;
    if (rush) m.dash -= dt;
    const v = m.speed * (rush ? 2.7 : 1) * (b.speedK || 1) * (m.slow > 0 ? 0.45 : 1); // speedK：戰場比較長時，畫面會讓怪物走快一點
    m.wob += dt * 5;
    m.x += ((c.x - m.x) / d) * v * dt;
    m.y += ((c.y - m.y) / d) * v * dt;
  }
  // 砲塔的每一種武器各自射擊
  const extra = Math.min(dt, b.haste);
  b.haste -= extra;
  for (const t of b.turrets) {
    for (const w of Object.keys(t.weapons)) {
      t.cd[w] = (t.cd[w] ?? 0) - dt - extra;
      if (t.cd[w] > 0) continue;
      if (fire(b, t, w)) t.cd[w] = 1 / (WEAPONS[w].rate * rateMult(t));
      else t.cd[w] = 0;
    }
  }
  b.monsters = alive(b);
  if (b.castle <= 0) b.state = "lose";
  else if (b.bossOut && !b.monsters.length) b.state = b.stage === STAGES.length - 1 ? "win" : "clear";
  return b;
}

/* ---------- 答對、升級 ---------- */
// 升級卡片：{ id, kind: "atk"|"spd"|"new"|"up", w 武器, title, desc }
function cards(t) {
  const all = [
    { id: "atk", kind: "atk", title: "攻擊力 +", desc: `每一發更痛（第 ${t.atk + 1} 級）` },
    { id: "spd", kind: "spd", title: "攻擊速度 +", desc: `射得更快（第 ${t.spd + 1} 級）` },
  ];
  for (const w of WEAPON_IDS) {
    const lv = t.weapons[w];
    if (!lv) all.push({ id: `new-${w}`, kind: "new", w, title: `學會 ${WEAPONS[w].name}`, desc: WEAPONS[w].desc });
    else if (lv < MAX_WLV) all.push({ id: `up-${w}`, kind: "up", w, title: `${WEAPONS[w].name} 升到 ${lv + 1} 級`, desc: WEAPONS[w].desc });
  }
  for (const card of all) {
    if (!card.w) continue;
    const next = { ...t.weapons, [card.w]: (t.weapons[card.w] || 0) + 1 };
    card.evolves = WEAPON_IDS.filter(w => !evolution(t.weapons, w) && evolution(next, w));
  }
  return all;
}
// 給 3 張不一樣的卡：一定有一張跟武器有關（學會新武器或武器升級）
export function makeOffer(t, rng = Math.random) {
  const all = cards(t), weaponCards = all.filter((c) => c.kind === "new" || c.kind === "up"), out = [];
  const ready = weaponCards.filter(c => c.evolves.length);
  const pool = ready.length ? ready : weaponCards;
  if (pool.length) out.push(pool[Math.floor(rng() * pool.length)]);
  const rest = all.filter((c) => !out.includes(c));
  while (out.length < 3 && rest.length) out.push(rest.splice(Math.floor(rng() * rest.length), 1)[0]);
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

// 玩家答對：追擊並蓄力；每答對 PER_UPGRADE 題得到一次升級
export function correct(b, p) {
  if (b.state !== "play" || b.bonus) return b;
  const t = b.turrets[p];
  t.energy = Math.min(ENERGY_MAX, t.energy + 1);
  t.correct++;
  if (!t.charged) {
    t.charged = true;
    b.events.push({ type:"power", x:t.x, y:t.y, p });
  }
  feedDragon(b, p);
  const m = byDanger(b, p)[0];
  if (m) { b.events.push({ type: "special", p, x1: t.x, y1: t.y, x2: m.x, y2: m.y }); damage(b, m, SPECIAL_DMG * dmgMult(t), p, "special"); }
  b.stars[p] = true;
  castTogether(b);
  b.monsters = alive(b);
  if (t.correct % PER_UPGRADE === 0) {
    t.picks++;
    if (!t.offer) t.offer = makeOffer(t, b.rng);
    b.events.push({ type: "offer", p });
  }
  return b;
}

// 選了一張升級卡
export function choose(b, p, cardId) {
  if (b.state !== "play" || b.bonus) return false;
  const t = b.turrets[p], card = t.offer && t.offer.find((c) => c.id === cardId);
  if (!card) return false;
  if (card.kind === "atk") t.atk++;
  else if (card.kind === "spd") t.spd++;
  else if (card.kind === "new") { t.weapons[card.w] = 1; t.cd[card.w] = 0; }
  else if (card.kind === "up") t.weapons[card.w] = Math.min(MAX_WLV, t.weapons[card.w] + 1);
  t.picks--;
  t.offer = t.picks > 0 ? makeOffer(t, b.rng) : null;
  b.events.push({ type: "upgrade", p, card });
  return true;
}

// 進下一關：怪物清空、城堡補 3 顆心，砲塔保留
export function nextStage(b) {
  b.egg = null;
  b.bonusPlayed = false; b.bonus = null; b.relay = null;
  b.stage++; b.spawned = 0; b.spawnT = 1.5; b.bossOut = false; b.monsters = []; b.state = "play";
  for (const t of b.turrets) t.charged = !STAGES[b.stage].charge;
  b.castle = Math.min(CASTLE_HP, b.castle + 3);
  return b;
}

export function takeEvents(b) { const e = b.events; b.events = []; return e; }
