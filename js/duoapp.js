// 一起守城堡（兩人合作塔防）的畫面。平板放在兩個孩子中間：
//   橫放：左邊、右邊是兩個孩子的答題區（各自轉向坐在兩端的孩子），中間是戰場。
//   直放：上面、下面是答題區（上面倒過來），中間是戰場。
// 戰場規則在 battle.js，題目在 duo.js。
import { TYPES, typeOf } from "./duo.js";
import { BONUSES, ENERGY_MAX, EVOLUTIONS, collectBonus, evolution, relaySeconds, startBonus, ultimate } from "./battle.js";
import { drawRealm, drawBurst, drawVortex, drawShot, drawWave } from "./castlefx.js";
import { dragonArt, eggArt, elements } from "./dragonart.js";
import { DRAGONS, fieldSpeed, dragonKey, setEgg, BATTLE_PACE, CASTLE_HP, STAGES, TEAM_SKILLS, WEAPONS, MAX_WLV, dmgMult, rateMult, castlePos, choose, correct, createBattle, nextStage, step, takeEvents } from "./battle.js";
import { activeProfile, loadDuo, loadGrade, loadProfiles, logSessionAs, saveDuo } from "./storage.js";
import { play, setSoundOn, soundOn, startMusic, stopMusic, unlock } from "./sfx.js";

/* ---------- 升級圖示（幼稚園看不懂字，升級卡和裝備都用圖示） ---------- */
const ICON = {
  bomb: `<path d="M28 17Q31 4 40 10" stroke="#644235" stroke-width="4" fill="none"/><circle cx="20" cy="28" r="16" fill="#514573" stroke="#302753" stroke-width="3"/><path d="M11 24q3-6 9-6" stroke="white" stroke-width="4" fill="none"/><path fill="#FF872D" d="m39 1 2 6 7 1-6 4 1 7-5-5-7 2 4-6-3-6 6 3Z"/>`,
  vine: `<path d="M8 43Q22 21 38 10" stroke="#12664D" stroke-width="5" fill="none"/><path d="M20 28Q0 25 7 6Q27 9 20 28ZM22 31Q30 16 45 24Q42 42 22 31ZM28 17Q21 1 44 3Q42 19 28 17Z" fill="#84CD48" stroke="#267044" stroke-width="2"/>`,
  star: `<path d="m3 43 22-29 9 9Z" fill="#BB8AEE"/><path d="M28 3l6 12 12 2-9 9 2 12-11-6-12 6 3-13-10-9 13-1Z" fill="#FFE466" stroke="#9B4E9F" stroke-width="2.8" stroke-linejoin="round"/>`,
  atk: `<path d="M34 6l8 8-20 20-4-4z" fill="#CFD8DC" stroke="#455A64" stroke-width="2.5" stroke-linejoin="round"/><path d="M12 26l10 10M8 40l8-8" stroke="#8D6E63" stroke-width="5" stroke-linecap="round"/><path d="M10 24l14 14" stroke="#FFB300" stroke-width="4" stroke-linecap="round"/>`,
  spd: `<path d="M8 12l12 12-12 12M22 12l12 12-12 12" fill="none" stroke="#FB8C00" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M36 14h8M38 24h8M36 34h8" stroke="#FFCC80" stroke-width="3.5" stroke-linecap="round"/>`,
  arrow: `<path d="M12 6c14 4 22 14 22 36" fill="none" stroke="#8D6E63" stroke-width="4" stroke-linecap="round"/><path d="M12 6v36" stroke="#BCAAA4" stroke-width="1.6"/><path d="M6 24h32" stroke="#5D4037" stroke-width="3" stroke-linecap="round"/><path d="M44 24l-8-5v10z" fill="#5D4037"/><path d="M6 24l-3-4M6 24l-3 4" stroke="#E53935" stroke-width="3" stroke-linecap="round"/>`,
  laser: `<rect x="3" y="18" width="14" height="12" rx="3" fill="#90A4AE" stroke="#455A64" stroke-width="2"/><path d="M17 24h28" stroke="#FFCDD2" stroke-width="10" stroke-linecap="round"/><path d="M17 24h28" stroke="#E53935" stroke-width="4" stroke-linecap="round"/>`,
  wave: `<circle cx="24" cy="24" r="5" fill="#7E57C2"/><circle cx="24" cy="24" r="12" fill="none" stroke="#9575CD" stroke-width="3.5"/><circle cx="24" cy="24" r="20" fill="none" stroke="#B39DDB" stroke-width="3.5"/>`,
  bolt: `<path d="M28 3L9 27h13l-4 18 21-26H26z" fill="#FFD600" stroke="#F57F17" stroke-width="2.5" stroke-linejoin="round"/>`,
  ice: `<g stroke="#29B6F6" stroke-width="3.5" stroke-linecap="round"><path d="M24 4v40M7 14l34 20M7 34l34-20"/><path d="M24 4l-5 5M24 4l5 5M24 44l-5-5M24 44l5-5M7 14l2 7M7 14l7-2M41 34l-2-7M41 34l-7 2M7 34l7 2M7 34l2-7M41 14l-7-2M41 14l-2 7"/></g>`,
};
const icon = (id, cls = "ico") => `<svg class="${cls}" viewBox="0 0 48 48" aria-hidden="true">${ICON[id]}</svg>`;
function weaponLevel(level) {
  if (level >= MAX_WLV) return '<b aria-label="已滿級">👑 MAX</b>';
  return `<span class="dots" aria-label="${level} 級">${"●".repeat(level)}<span class="off">${"●".repeat(MAX_WLV - level)}</span></span>`;
}

function cardFace(c, t) {
  const badge = c.kind === "new" ? '<span class="badge new">★</span>' : '<span class="badge up">▲</span>';
  if (c.w) {
    const next = (t.weapons[c.w] || 0) + 1;
    if (c.evolves?.length) return `<span class="badge new">✦</span>${icon(c.w, "ico big")}<small>${c.title}</small><b class="evo-name">進化！${EVOLUTIONS[c.evolves[0]].name}</b>`;
    if (next === MAX_WLV) return `${badge}${icon(c.w, "ico big")}<small>${c.title}</small><b class="evo-name">再學${WEAPONS[EVOLUTIONS[c.w].partner].name}進化</b>`;
    return `${badge}${icon(c.w, "ico big")}${weaponLevel(next)}<small>${c.title}</small>`;
  }
  const multiplier = c.kind === "atk" ? dmgMult : rateMult;
  const next = t[c.kind] + 1;
  const before = Math.round(multiplier(t) * 100);
  const after = Math.round(multiplier({ ...t, [c.kind]: next }) * 100);
  return `${badge}${icon(c.kind, "ico big")}<small>${c.kind === "atk" ? "攻擊力" : "攻速"} Lv.${next}</small>
    <b class="boost-preview">${before}% → ${after}%</b>`;
}

const $ = (id) => document.getElementById(id);
const WATCH_S = 1.2;           // 答對後讓孩子看戰場
const SOLUTION_S = 1.5;
const AUTO_PICK_S = 12;        // 升級卡太久沒選就自動選
const COLORS = ["#F57C00", "#1E88E5"];
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const setup = [{ name: "", type: "" }, { name: "", type: "" }];
let startStage = 0, bound = false, logged = false;
let teamSkill = "meteor";
const G = { on: false, b: null, raf: 0, last: 0, timers: [], players: [], fx: [], land: true, L: 1, S: 1, t0: 0, phase: "" };

/* ---------- 怪物圖（自己畫的可愛造型） ---------- */
const EYES = (y = 44, dx = 14, cx = 60) => `<ellipse cx="${cx - dx}" cy="${y}" rx="6" ry="7.5" fill="#fff"/><ellipse cx="${cx + dx}" cy="${y}" rx="6" ry="7.5" fill="#fff"/><circle cx="${cx - dx + 1}" cy="${y + 1.5}" r="3.6" fill="#2B1B17"/><circle cx="${cx + dx + 1}" cy="${y + 1.5}" r="3.6" fill="#2B1B17"/><circle cx="${cx - dx + 2.4}" cy="${y}" r="1.2" fill="#fff"/><circle cx="${cx + dx + 2.4}" cy="${y}" r="1.2" fill="#fff"/>`;
const MOUTH = (y = 60, cx = 60) => `<path d="M${cx - 8} ${y}q8 7 16 0" fill="none" stroke="#2B1B17" stroke-width="3" stroke-linecap="round"/>`;
const ART = {
  cactus: `<g stroke="#245847" stroke-width="4" fill="#68BD69" stroke-linejoin="round">
    <path d="M32 90V69Q7 68 8 42a9 9 0 0 1 18 0q0 9 7 9V32a26 26 0 0 1 52 0v24q9 0 9-12a9 9 0 0 1 18 0q0 30-27 30v16Z"/>
    <path d="M43 37v45M74 35v47" stroke="#ABD77C"/><path d="M58 21Q28 12 51 4l9 7Q74-4 79 9L67 22Z" fill="#FF7585" stroke="#9B3850"/></g>
    ${EYES(51,12)}${MOUTH(68)}`,
  scorpion: `<g stroke="#70352E" stroke-width="4" stroke-linejoin="round" fill="#FFB93C">
    <path d="M79 67Q119 6 70 13" stroke-width="15" fill="none"/><path d="M79 67Q119 6 70 13" stroke="#FFB235" stroke-width="9" stroke-dasharray="10 3" fill="none"/>
    <path d="M76 6Q44-1 46 28l15-10 14 5Z" fill="#F46146"/>
    <path d="M36 65 14 85m31-11L31 95m52-30 23 20M73 74l15 21"/>
    <ellipse cx="60" cy="61" rx="34" ry="28"/><path d="M32 62Q-6 61 6 22l12 15 12-12Q42 42 32 62Zm56 0q38-1 26-40l-12 15-12-12Q78 42 88 62Z" fill="#EB623B"/>
    <path d="m36 24 14 10 10-15 10 15 14-10-5 20H41Z" fill="#FFE678"/></g>${EYES(57)}${MOUTH(73)}`,
  jelly: `<path d="M31 59q-16 17 0 31m18-31q-11 22 2 35m17-36q16 18 0 33m19-34q-9 13 6 24" fill="none" stroke="#EBC8FF" stroke-width="9" stroke-linecap="round"/>
    <path d="M16 59a44 46 0 0 1 88 0q-8 17-22 5-10 12-22 1-12 11-22-1-14 12-22-5Z" fill="#DA9DFF" stroke="#593C9B" stroke-width="4"/>
    <ellipse cx="44" cy="27" rx="12" ry="6" fill="#FFE6FF" transform="rotate(-28 44 27)"/>${EYES(45)}${MOUTH(56)}`,
  kraken: `<g stroke="#392362" stroke-linejoin="round">
    <path d="M45 56Q8 97 11 44M49 60Q39 101 23 83M72 59Q82 104 97 81M78 58Q110 95 108 36" fill="none" stroke-width="19" stroke-linecap="round"/>
    <path d="M45 56Q8 97 11 44M49 60Q39 101 23 83M72 59Q82 104 97 81M78 58Q110 95 108 36" fill="none" stroke="#B877ED" stroke-width="11" stroke-linecap="round"/>
    <path d="M23 49Q21 8 60 9Q99 8 97 49Q91 85 60 80Q28 85 23 49Z" fill="#9654D2" stroke-width="4"/>
    <path d="M34 17 48 23 60 3 72 23 86 17 78 32H42Z" fill="#FFE675" stroke-width="3"/><ellipse cx="60" cy="66" rx="10" ry="7" fill="#FD9FAD" stroke-width="4"/></g>${EYES(48,17)}`,
  acorn: `<path d="M26 38Q19 79 60 95Q101 79 94 38Z" fill="#E39749" stroke="#773A21" stroke-width="4"/>
    <path d="M60 27Q55 6 78 6" stroke="#633D28" stroke-width="7" fill="none"/>
    <path d="M60 18Q33-6 22 10Q35 32 60 18" fill="#82BD4B" stroke="#366831" stroke-width="3"/>
    <path d="M18 45Q18 16 60 16T102 45Q60 57 18 45" fill="#935333" stroke="#512E24" stroke-width="4"/>
    <path d="m32 30 9 7 10-9 10 9 10-9 9 7 8-6" stroke="#EABD76" stroke-width="4" fill="none"/>${EYES(61,13)}${MOUTH(75)}`,
  stag: `<g stroke-linecap="round" stroke-linejoin="round">
    <path d="M44 47Q20 32 25 6M27 25 8 14M32 35 43 14M76 47Q100 32 95 6M93 25l19-11M88 35 77 14" stroke="#78412B" stroke-width="9" fill="none"/>
    <path d="M38 49Q7 32 5 47Q12 73 36 62M82 49Q113 32 115 47Q108 73 84 62" fill="#F3BA6A" stroke="#744227" stroke-width="4"/>
    <path d="M27 56Q26 25 60 31Q94 25 93 56Q86 94 60 95Q34 94 27 56" stroke="#593723" stroke-width="4" fill="#BA6234"/>
    <path d="m60 45-18-19 12 1 6-16 6 16 13-1Z" fill="#8AF6B1" stroke="#265A45" stroke-width="3"/>
    <ellipse cx="60" cy="78" rx="19" ry="14" fill="#FFE0A6"/><ellipse cx="60" cy="73" rx="9" ry="6" fill="#482735"/></g>${EYES(56,16)}`,
  cog: `<g stroke="#343354" stroke-width="4" fill="#F6B346">
    <path d="M50 5h20l3 12 10 4 12-5 13 16-8 10 1 12 11 7-7 18-14-1-8 7-1 11H38l-1-11-8-7-14 1-7-18 11-7 1-12-8-10 13-16 12 5 10-4Z"/>
    <circle cx="60" cy="54" r="30" fill="#475274"/><path d="M38 48H82" stroke="#80E9F6" stroke-width="13" stroke-linecap="round"/></g>${EYES(48,12)}${MOUTH(67)}`,
  titan: `<g stroke="#262343" stroke-width="4" stroke-linejoin="round">
    <path d="M20 40 8 12 41 29H79L112 12 100 40V80H20Z" fill="#EBAD4D"/>
    <rect x="22" y="24" width="76" height="66" rx="19" fill="#57548B"/>
    <path d="M3 57 18 44 32 64 21 91H5Zm114 0-15-13-14 20 11 27h16Z" fill="#88C9E9"/>
    <path d="M31 44h58l-6 18H37Z" fill="#151E3A"/><path d="m40 49 12 5m28-5-12 5" stroke="#FF7977" stroke-width="6"/>
    <circle cx="60" cy="21" r="17" fill="#FFF2BF"/><path d="M60 9v12l9 4" fill="none"/><path d="M41 75h38" stroke="#FFDE84" stroke-width="7" stroke-dasharray="5 3"/></g>`,
  hare: `<g stroke="#713754" stroke-width="4" fill="#FFF3EF">
    <ellipse cx="40" cy="32" rx="13" ry="30" transform="rotate(-18 40 32)"/>
    <ellipse cx="80" cy="32" rx="13" ry="30" transform="rotate(18 80 32)"/>
    <path stroke="#F28FA6" stroke-width="7" stroke-linecap="round" d="M35 16l8 20m42-20-8 20"/>
    <ellipse cx="60" cy="63" rx="43" ry="31"/><circle cx="43" cy="60" r="5" fill="#462640"/><circle cx="77" cy="60" r="5" fill="#462640"/>
    <path d="M52 74q8 8 16 0M31 45l18 6m40-6-18 6" fill="none"/></g>`,
  crab: `<g fill="#F37442" stroke="#763446" stroke-width="4" stroke-linejoin="round">
    <path d="M34 62L11 80m30-9L26 93m60-31 23 18M79 71l15 22" stroke-width="8"/>
    <path d="M29 59Q-6 46 9 15l12 16 8-21q21 22 0 49m62 0q35-13 20-44L99 31l-8-21Q70 32 91 59"/>
    <ellipse cx="60" cy="60" rx="38" ry="27"/><circle cx="47" cy="40" r="6"/><circle cx="73" cy="40" r="6"/>
    <path fill="#79D5DF" d="M60 51l24 7q0 25-24 37Q36 83 36 58Z"/><path stroke="#FFF" d="M60 59v24M49 69h22"/></g>`,
  puffer: `<g stroke="#215977" stroke-width="3" stroke-linejoin="round"><path d="M36 49Q4 19 12 61L6 72Q21 82 36 64M84 49Q116 19 108 61L114 72Q99 82 84 64" fill="#FFBC42"/><path d="M32 31L26 16L44 22L56 6L68 21L86 12L85 35" fill="#5ED7DA"/><ellipse cx="60" cy="55" rx="39" ry="36" fill="#38C6CF"/></g><ellipse cx="60" cy="69" rx="32" ry="20" fill="#FFF8CD"/><path d="M36 34L39 30M46 30L49 27" stroke="white" stroke-width="5" stroke-linecap="round"/>${EYES(50,16)}<ellipse cx="60" cy="65" rx="8" ry="6" fill="#612E47" stroke="#FF9363" stroke-width="4"/>`,
  owl: `<g stroke="#393165" stroke-width="3.2" stroke-linejoin="round"><path d="M39 55L4 29L14 58L8 56L35 81M81 55L116 29L106 58L112 56L85 81" fill="#8B77E4"/><path d="M25 13L48 25H72L95 13L90 39Q108 89 60 92Q12 89 30 39Z" fill="#6B55C1"/><path d="M55 21L68 5L65 18L75 16L58 36L61 22Z" fill="#FFE044"/></g><path d="M60 43C28 15 9 70 60 78C111 70 92 15 60 43" fill="#E4EAFF"/>${EYES(51,15)}<path d="M51 59L60 71L69 59Z" fill="#FFBD32" stroke="#553054" stroke-width="2"/>`,
  ember: `<path d="M54 92Q9 88 23 37L38 51Q30 25 62 5Q58 29 79 37L87 22Q121 91 65 93Z" fill="#FF633B" stroke="#8A2C39" stroke-width="3.5" stroke-linejoin="round"/><path d="M60 89Q24 86 38 60L47 65Q45 49 64 33Q63 53 82 54Q100 84 60 89" fill="#FFDA52"/>${EYES(63,13)}${MOUTH(75)}`,
  moon: `<g stroke="#382456" stroke-width="3" stroke-linejoin="round"><path d="M30 37L6 26L19 56L8 51L34 79M90 37L114 26L101 56L112 51L86 79" fill="#9A7DFE"/><circle cx="60" cy="56" r="37" fill="#443263" stroke="#FFDF68" stroke-width="5"/><path d="M36 29L31 6L49 18L60 3L71 18L89 6L84 29Z" fill="#FFD85A"/><path d="M55 19L60 12L65 19L60 26Z" fill="#DE4C98" stroke-width="1.6"/></g><path d="M29 57Q54 99 92 53Q83 105 40 83Z" fill="#BB9BFF"/>${EYES(51,16)}<path d="M48 62Q60 80 72 62Z" fill="#FF96BC"/>`,

  slime: `<path d="M18 86c-6 0-8-6-5-11C20 58 30 22 60 22s40 36 47 53c3 5 1 11-5 11z" fill="#7BD389" stroke="#3E9B52" stroke-width="3"/><ellipse cx="40" cy="38" rx="9" ry="5" fill="#fff" opacity=".55" transform="rotate(-25 40 38)"/>${EYES(52)}${MOUTH(68)}`,
  bat: `<path d="M44 46C30 28 12 30 4 44c8-2 12 4 10 10 6-5 13-2 14 4 4-6 12-6 16-2z" fill="#7E57C2" stroke="#4527A0" stroke-width="2.5"/><path d="M76 46c14-18 32-16 40-2-8-2-12 4-10 10-6-5-13-2-14 4-4-6-12-6-16-2z" fill="#7E57C2" stroke="#4527A0" stroke-width="2.5"/><circle cx="60" cy="52" r="28" fill="#9575CD" stroke="#4527A0" stroke-width="3"/>${EYES(48, 11)}<path d="M52 64q8 6 16 0" fill="none" stroke="#2B1B17" stroke-width="3" stroke-linecap="round"/>`,
  ghost: `<path d="M26 90V50c0-22 15-34 34-34s34 12 34 34v40l-8-7-9 7-9-7-8 7-8-7-9 7-9-7z" fill="#F5F7FF" stroke="#9FA8DA" stroke-width="3" stroke-linejoin="round"/>${EYES(48, 12)}<ellipse cx="60" cy="66" rx="6" ry="7" fill="#2B1B17"/>`,
  rock: `<path d="M20 84l-6-26 12-26 22-14 28 2 22 18 6 26-8 20z" fill="#A1887F" stroke="#5D4037" stroke-width="3" stroke-linejoin="round"/><path d="M40 38l12 4M80 38l-12 4" stroke="#3E2723" stroke-width="4" stroke-linecap="round"/>${EYES(50, 14)}${MOUTH(68)}`,
  dragon: `<path d="M30 52C16 40 8 44 4 34c10 2 14-4 22 2" fill="#FFB74D" stroke="#E65100" stroke-width="2.5"/><path d="M90 52c14-12 22-8 26-18-10 2-14-4-22 2" fill="#FFB74D" stroke="#E65100" stroke-width="2.5"/><path d="M42 24l-6-14 14 8M78 24l6-14-14 8" fill="#FFF3E0" stroke="#E65100" stroke-width="2.5" stroke-linejoin="round"/><ellipse cx="60" cy="56" rx="34" ry="32" fill="#FF8A65" stroke="#D84315" stroke-width="3"/><ellipse cx="60" cy="68" rx="20" ry="16" fill="#FFE0B2"/>${EYES(46, 13)}<path d="M50 70q10 8 20 0" fill="none" stroke="#2B1B17" stroke-width="3" stroke-linecap="round"/>`,
  mushroom: `<path d="M37 60q-4 32 23 32t23-32" fill="#FFF2D7" stroke="#8B543F" stroke-width="3"/><path d="M10 61C13 33 35 15 60 15s47 18 50 46Q60 75 10 61Z" fill="#F67276" stroke="#A73557" stroke-width="3"/><circle cx="58" cy="35" r="10" fill="#FFF3DD"/><circle cx="33" cy="51" r="6" fill="#FFF3DD"/><circle cx="84" cy="48" r="7" fill="#FFF3DD"/>${EYES(73, 10)}${MOUTH(85)}`,
  crystal: `<path d="M16 69 27 35 45 47 58 9 81 31 89 55 102 34 111 71 91 89H29Z" fill="#8A9DFD" stroke="#4947A9" stroke-width="3" stroke-linejoin="round"/><path d="m58 10-4 49 27-28m-65 38 38-10 37 30m-2-34 22 16" fill="none" stroke="#DDE6FF" stroke-width="3" stroke-linejoin="round"/>${EYES(53, 12)}${MOUTH(71)}`,
  bee: `<ellipse cx="37" cy="33" rx="16" ry="25" transform="rotate(-34 37 33)" fill="#D5F5FF" stroke="#5BB1C7" stroke-width="3"/><ellipse cx="82" cy="33" rx="16" ry="25" transform="rotate(34 82 33)" fill="#D5F5FF" stroke="#5BB1C7" stroke-width="3"/><ellipse cx="60" cy="58" rx="35" ry="29" fill="#FFC94D" stroke="#6B472B" stroke-width="3"/><path d="M30 70q30 17 60 0l-6 9q-24 12-48 0Z" fill="#6B472B"/>${EYES(52, 12)}${MOUTH(65)}`,
};
const svgOf = (id) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 100" aria-hidden="true">${ART[id]}</svg>`;
const IMG = {};
for (const id of Object.keys(ART)) { if (typeof Image !== "undefined") { IMG[id] = new Image(); IMG[id].src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgOf(id))}`; } }

const dragonImages = {};
for (const key of Object.keys(DRAGONS)) {
  if (typeof Image === "undefined") break;
  const img = new Image();
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(dragonArt(key));
  dragonImages[key] = img;
}

function renderBook() {
  const { dragons } = loadDuo(), ids = Object.keys(DRAGONS);
  $("dBook").hidden = !$("dHatch").checked;
  $("dFound").textContent = $("dBook").hidden ? "經典版" : `圖鑑 ${ids.filter(id => dragons.includes(id)).length} / ${ids.length}`;
  $("dNest").innerHTML = ids.map(key => {
    const d = DRAGONS[key], found = dragons.includes(key);
    return `<div style="--hue:${d.color}" class="${found ? "found" : ""}">
      ${dragonArt(key)}<b>${found ? "✓ " : ""}${d.name}</b>
      <span>${[...key].map(id => elements[id].name).join(" ＋ ")}</span>
      <small>${d.desc}</small></div>`;
  }).join("");
}

/* ---------- 設定頁 ---------- */
function gradeOf(name) {
  // 依那位家人的年級挑預設題目：國小 → 九九乘法，幼兒園 → 10 以內加法
  const keep = activeProfile();
  try { localStorage.setItem("soroban.activeProfile.v1", name); } catch { /* 用預設 */ }
  const g = loadGrade();
  try { localStorage.setItem("soroban.activeProfile.v1", keep); } catch { /* 用預設 */ }
  return g;
}
function renderSetup() {
  renderBook();
  const names = loadProfiles(), { best } = loadDuo();
  setup.forEach((s, i) => {
    if (!names.includes(s.name)) s.name = names[Math.min(i, names.length - 1)];
    if (!s.type) s.type = gradeOf(s.name) === "school" ? "mixs" : "mixk";
    $(`dName${i}`).innerHTML = names.map((n) => `<option>${n.replace(/</g, "&lt;")}</option>`).join("");
    $(`dName${i}`).value = s.name;
    $(`dType${i}`).innerHTML = TYPES.map((t) => `<button data-v="${t.id}" aria-pressed="${s.type === t.id}">${t.name}</button>`).join("");
  });
  const open = Math.min(STAGES.length - 1, best);
  $("dSkills").innerHTML = Object.entries(TEAM_SKILLS).map(([id, s]) => `<button data-skill="${id}" aria-pressed="${id === teamSkill}"><span class="sigil" aria-hidden="true">${s.icon}</span><b>${s.name}</b><small>${s.desc}</small></button>`).join("");
  if (startStage > open) startStage = 0;
  $("dStages").innerHTML = STAGES.map((st, i) => `<button data-v="${i}" aria-pressed="${startStage === i}" ${i > open ? "disabled" : ""}><span class="dmon">${svgOf(st.monster)}</span><b>第 ${i + 1} 關</b><small>${i > open ? "還沒打開" : st.name}</small></button>`).join("");
  const info = STAGES[startStage];
  $("dTip").innerHTML = info.bossKind ? `<span class="boss-preview">${svgOf(info.bossKind)}<b>${info.bossName}</b></span>` : "";
  if (info.hint) $("dTip").append(info.hint + " 各答對一題點亮砲塔。");
  $("dTip").hidden = !info.hint;
  $("dBest").textContent = best >= STAGES.length ? `${STAGES.length} 關都守住了！可以從任何一關開始。` : `已開放到第 ${open + 1} 關（共 ${STAGES.length} 關）。`;
}
export function renderDuo() { bind(); stopGame(false); renderSetup(); }
export function leaveDuo() { stopGame(); }

/* ---------- 版面 ---------- */
const pane = (i) => $(`dPane${i}`);
const q$ = (i, sel) => pane(i).querySelector(sel);
const later = (fn, ms) => { const t = setTimeout(fn, ms); G.timers.push(t); return t; };

function layout() {
  const land = innerWidth >= innerHeight;
  G.land = land;
  $("duoPlay").classList.toggle("land", land);
  G.players.forEach((p, i) => {
    if (p.autoRot) p.rot = land ? (i ? 270 : 90) : (i ? 0 : 180);
    pane(i).style.setProperty("--rot", `${p.rot}deg`);
    pane(i).dataset.side = p.rot % 180 ? "side" : "flat";
  });
  // 戰場：x 軸是兩個孩子之間的方向（長度 L），另一個方向長度 S
  const cv = $("dField"), r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
  G.dpr = dpr;
  G.L = land ? r.width : r.height; G.S = land ? r.height : r.width;
  if (G.b) {
    const aspect = G.S / G.L;
    // 戰場比例改變時，怪物和砲塔跟著縮放，走到城堡的時間不變
    const k = aspect / G.b.aspect;
    for (const m of G.b.monsters) m.y *= k;
    for (const t of G.b.turrets) t.y = aspect / 2;
    for (const f of G.fx) for (const key of ["y", "y1", "y2"]) if (f[key] !== undefined) f[key] *= k;
    for (const f of G.fx) if (f.hits) for (const hit of f.hits) hit.y *= k;
    G.b.aspect = aspect;
    speedFix();
  }
}
// 戰場座標 → 畫布座標
function toScreen(x, y) {
  const s = G.L * G.dpr;
  return G.land ? [x * s, y * s] : [y * s, x * s];
}

/* ---------- 開始、關卡 ---------- */
function start() {
  logged = false;
  unlock(); startMusic();
  G.players = setup.map((s, i) => ({
    name: s.name, type: typeOf(s.type), firstTry: 0, wrong: 0, misses: [], wait: 0, q: null,
    color: COLORS[i], rot: 0, autoRot: true, pickT: 0,
  }));
  G.hatch = $("dHatch").checked;
  G.fx = []; G.timers = []; G.t0 = Date.now(); G.on = true;
  G.powerStatus = "";
  $("duoPlay").hidden = false;
  $("dPause").disabled = false;
  $("dPause").textContent = "暫停";
  document.body.classList.add("duo-on");
  G.players.forEach((p, i) => { q$(i, ".pname").textContent = p.name; pane(i).style.setProperty("--pc", p.color); });
  layout();
  G.b = createBattle({ aspect: G.S / G.L, stage: startStage, skill: teamSkill });
  try { document.documentElement.requestFullscreen?.().catch(() => {}); } catch { /* 不支援就算了 */ }
  try { navigator.wakeLock?.request("screen").then((l) => { G.lock = l; }).catch(() => {}); } catch { /* 不支援就算了 */ }
  stageIntro();
  G.last = performance.now();
  cancelAnimationFrame(G.raf);
  G.raf = requestAnimationFrame(loop);
}
// 模擬是用比例 0.75 的戰場調平衡的；戰場比較長的時候怪物走快一點，走到城堡的時間一樣
function speedFix() { G.b.speedK = fieldSpeed(G.b); }

function stageIntro() {
  speedFix();
  renderTeam();
  if (!G.hatch) return countdown();
  // 兩個人坐在不同方向，各自選蛋時暫停戰場，不用搶時間。
  G.phase = "eggs";
  G.pair = [null, null];
  $("dPause").disabled = true;
  for (const k of [0, 1]) {
    showMsg(k, `<div class="egg-pick">
      <b>第 ${G.b.stage + 1} 關 · ${STAGES[G.b.stage].name}</b>
      <div>${Object.entries(elements).map(([id, el]) =>
        `<button data-egg="${id}" aria-pressed="false" style="--hue:${el.color}">${eggArt(id)}<b>${el.name}</b><small></small></button>`
      ).join("")}</div>
      <span role="status">${STAGES[G.b.stage].hint || "各選一顆蛋，看看會孵出誰！"}</span></div>`);
  }
}

function pickEgg(k, id) {
  if (!G.on || G.phase !== "eggs" || !elements[id]) return;
  G.pair[k] = id;
  play("ice");
  if (G.pair.every(Boolean)) {
    setEgg(G.b, ...G.pair);
    countdown();
    return;
  }
  // 保留原按鈕，另一位同時按下時不會因重畫而漏掉。
  const found = loadDuo().dragons;
  for (const btn of pane(k).querySelectorAll("[data-egg]")) btn.setAttribute("aria-pressed", String(btn.dataset.egg === id));
  q$(k, ".egg-pick span").textContent = "等隊友選蛋，還可以改選喔！";
  q$(1 - k, ".egg-pick span").textContent = `隊友選了${elements[id].name}，換你選！`;
  for (const btn of pane(1 - k).querySelectorAll("[data-egg]")) {
    const key = dragonKey(id, btn.dataset.egg);
    btn.querySelector("small").innerHTML = dragonArt(key) + (found.includes(key) ? "✓ " : "") + DRAGONS[key].name;
  }
}

function countdown() {
  const st = STAGES[G.b.stage];
  G.phase = "intro";
  play("stage");
  const key = G.b.egg?.key;
  for (const k of [0, 1]) {
    renderSide(k);
    showMsg(k, key ? `<span class="mmon">${dragonArt(key)}</span><b>${DRAGONS[key].name}</b><span>${DRAGONS[key].desc} · 各答對一題孵化！</span>`
      : `<span class="mmon">${svgOf(st.bossKind ?? st.monster)}</span><b>第 ${G.b.stage + 1} 關 · ${st.name}</b><span>${st.bossKind ? st.hint : ""}</span>`);
  }
  renderTeam();
  later(() => { $("dPause").disabled = false; G.phase = "play"; for (const k of [0, 1]) { hideMsg(k); if (!G.players[k].q) nextQ(k); } }, 2200);
}

/* ---------- 每一格畫面 ---------- */
function loop(now) {
  if (!G.on) return;
  const dt = Math.min(0.05, (now - G.last) / 1000);
  G.last = now;
  if (G.phase === "play") {
    step(G.b, dt * BATTLE_PACE);
    handleEvents(takeEvents(G.b));
    for (const k of [0, 1]) tickSide(k, dt);
    afterStep();
    renderPowers();
    if (startBonus(G.b)) {
      G.phase = "bonus";
      G.bonusTime = 8;
      play("offer");
      renderBonus();
    }
  } else if (G.phase === "bonus") tickBonus(dt);
  draw(dt);
  G.raf = requestAnimationFrame(loop);
}

function afterStep() {
  const b = G.b;
  if (b.state === "clear") {
    G.phase = "between";
    const d = loadDuo(); if (b.stage + 1 > d.best) { d.best = b.stage + 1; saveDuo(d); }
    play("clear");
    for (const k of [0, 1]) showMsg(k, `<b>守住了！</b><span class="mmon">${svgOf(STAGES[b.stage + 1].monster)}</span><span>下一關：${STAGES[b.stage + 1].name}</span>`);
    later(() => { nextStage(b); stageIntro(); }, 2600);
  } else if (b.state === "win" || b.state === "lose") {
    G.phase = "end";
    const win = b.state === "win";
    stopMusic(); play(win ? "win" : "lose");
    if (win) { const d = loadDuo(); d.best = STAGES.length; saveDuo(d); }
    finishLog();
    for (const k of [0, 1]) {
      const scores = b.scores;
      const row = (label, values) => {
        const tied = values[0] === values[1];
        const cell = p => !tied && values[p] > values[1-p] ? `<strong>👑 ${values[p]}</strong>` : values[p];
        return `<tr><th>${label}${tied ? "（平手）" : ""}</th><td>${cell(k)}</td><td>${cell(1-k)}</td></tr>`;
      };
      showMsg(k, `<div class="battle-result">
        <b>${win ? "守住最後一關了！" : "守到第 " + (b.stage + 1) + " 關！"}</b>
        <table><thead><tr><th>本局戰績</th><th>你</th><th class="mate"></th></tr></thead>
        <tbody>${row("擊倒", scores.slice(0, 2).map(s => s.kills))}
        ${row("傷害", scores.slice(0, 2).map(s => Math.round(s.damage * 10) / 10))}
        <tr><th>答對</th><td>${b.turrets[k].correct}</td><td>${b.turrets[1-k].correct}</td></tr></tbody></table>
        <div>合招 ${b.casts} 次・大絕接力 ${b.combos} 次・合作擊倒 ${scores[2].kills} 隻・傷害 ${Math.round(scores[2].damage * 10) / 10}</div>
        <div class="mbtns"><button class="btn primary" data-act="again">${win ? "再玩一次" : "從這一關再來"}</button><button class="btn" data-act="exit">回去</button></div></div>`);
      q$(k, ".mate").textContent = G.players[1-k].name === G.players[k].name ? "隊友" : G.players[1-k].name;
    }
  }
}

/* ---------- 中場驚喜：保留原本的題目、答錯提示和升級倒數 ---------- */
function renderBonus() {
  const { id, taps } = G.b.bonus, event = BONUSES[id];
  for (const k of [0, 1]) {
    const buttons = Array.from({ length: event.count }, (_, i) => {
      const done = taps[k].includes(i);
      return `<button data-bonus="${i}" aria-label="${event.name} ${i+1}" ${done ? "disabled" : ""}>${done ? "✓" : event.icon}</button>`;
    });
    showMsg(k, `<div class="bonus-game">
      <b>${event.name} · <span class="seconds">${Math.ceil(G.bonusTime)}</span> 秒</b>
      <span>${event.hint}</span><div>${buttons.join("")}</div>
      <strong role="status"></strong></div>`);
  }
  bonusStatus();
}

function bonusStatus() {
  const b = G.b, { id, taps } = b.bonus;
  const total = taps[0].length + taps[1].length;
  if (total === BONUSES[id].count * 2) G.bonusTime = Math.min(G.bonusTime, 1.3);
  for (const k of [0, 1]) {
    let text = "怪物停住了，點一點！";
    if (total) {
      if (id === "coins") text = `一起撿了 ${total} 枚 · 能量 ${b.turrets[k].energy}/${ENERGY_MAX}` + (total === 6 ? " ＋護盾" : "");
      if (id === "heart") text = `城堡 ♥ ${b.castle}/${CASTLE_HP}` + (b.shield ? " ＋護盾" : "");
      if (id === "rainbow") text = `全隊攻速加倍 ${total * 4} 秒！`;
    }
    q$(k, ".bonus-game strong").textContent = text;
  }
}

function tickBonus(dt) {
  G.bonusTime -= dt;
  if (G.bonusTime > 0) {
    for (const k of [0, 1]) {
      const seconds = q$(k, ".seconds"), value = String(Math.ceil(G.bonusTime));
      if (seconds.textContent !== value) seconds.textContent = value;
    }
    return;
  }
  G.b.bonus = null;
  G.phase = "play";
  for (const k of [0, 1]) { hideMsg(k); renderHearts(k); }
  renderPowers(); renderTeam();
}

function renderPowers() {
  const b = G.b, haste = Math.ceil(b.haste / BATTLE_PACE);
  const target = b.monsters.some(m => m.hp > 0 && m.y >= 0 && m.y <= b.aspect);
  const state = [b.stage, haste, target, ...b.turrets.map(t => t.energy), relaySeconds(b, 0), relaySeconds(b, 1)].join();
  if (state === G.powerStatus) return;
  G.powerStatus = state;
  for (const t of b.turrets) {
    const btn = q$(t.p, ".ultimate"), seconds = relaySeconds(b, t.p);
    const ready = t.energy === ENERGY_MAX;
    btn.disabled = !ready || (!target && !seconds);
    btn.classList.toggle("relay", ready && !!seconds);
    const label = ready && seconds ? `接力 ${seconds} 秒` : ready && !target ? "等怪出現" : "大絕招";
    btn.innerHTML = `<b>⚡${label}</b><small>${ready && !btn.disabled ? "點我發射！" : `${"◆".repeat(t.energy)}${"◇".repeat(ENERGY_MAX - t.energy)} ${t.energy}/${ENERGY_MAX}`}</small>`;
    q$(t.p, ".pstat").textContent = haste ? `🌈 ×2 · ${haste}秒` : t.charged ? `第 ${b.stage + 1} 關` : "⚡答對充能";
  }
}

/* ---------- 答題區 ---------- */
function nextQ(k) {
  const p = G.players[k];
  let q;
  do { q = p.type.make(Math.random); } while (p.q && q.text === p.q.text && q.ans === p.q.ans);
  p.q = q; p.misses = [];
  renderSide(k);
}

function renderHearts(k) {
  q$(k, ".hearts").textContent = `城堡 ${"♥".repeat(G.b.castle)}${"♡".repeat(CASTLE_HP - G.b.castle)}`;
}

function renderTeam() {
  const b = G.b, s = TEAM_SKILLS[b.skill];
  const [orange, blue] = b.stars;
  let status = "等兩人集星";
  if (orange && blue) status = b.shield ? "下個盾準備好了" : "等怪物出現";
  else if (orange) status = "等藍方集星";
  else if (blue) status = "等橘方集星";
  else if (b.shield) status = "保護中";
  else if (b.casts) status = `已合招 ${b.casts} 次`;
  let dragon = "";
  if (b.egg) {
    const { key, level, answers } = b.egg;
    const progress = level === 3 ? "滿級" : answers.map((n, i) => `<i class="charge${i}">${n > level ? "●" : "○"}</i>`).join("");
    dragon = `<div class="hatch-status">${DRAGONS[key].name} · ${level ? level + " 級" : "孵化"} ${progress}</div>`;
  }
  $("dTeam").innerHTML = `<span aria-hidden="true">${orange ? "★" : "☆"}${blue ? "★" : "☆"}</span> ${s.name} · ${status}${dragon}`;
}

function renderSide(k) {
  const p = G.players[k], t = G.b.turrets[k];
  renderHearts(k);
  renderPowers();
  const gear = q$(k, ".gear");
  const compact = Object.keys(t.weapons).length + Number(t.atk > 0) + Number(t.spd > 0) > 6;
  gear.classList.toggle("compact", compact);
  gear.innerHTML = Object.entries(t.weapons).map(([w, lv]) => {
    const evo = evolution(t.weapons, w);
    if (evo) return `<span class="chip evolved" title="${evo.name}・${evo.desc}">${icon(w)}<b>✦${compact ? "進化" : evo.name}</b></span>`;
    const level = compact && lv < MAX_WLV ? lv : weaponLevel(lv);
    return `<span class="chip" title="${WEAPONS[w].name} ${lv} 級">${icon(w)}${level}</span>`;
  }).join("")
    + (t.atk ? `<span class="chip" title="攻擊力">${icon("atk")}Lv.${t.atk}</span>` : "") + (t.spd ? `<span class="chip" title="攻擊速度">${icon("spd")}Lv.${t.spd}</span>` : "");
  const offer = p.wait > 0 ? null : t.offer;
  q$(k, ".cards").hidden = !offer;
  q$(k, ".quiz").hidden = !!offer;
  if (offer) {
    q$(k, ".cards").innerHTML = `<div>${offer.map((c) => `<button class="card k-${c.kind}" data-card="${c.id}">${cardFace(c, t)}</button>`).join("")}</div>`;
    return;
  }
  const { q, misses } = p, solved = misses.length === 2, watch = p.wait > 0 && !solved;
  const showQ = !!q && !watch;
  q$(k, ".qscene").hidden = !showQ || !q?.scene;
  q$(k, ".qtext").hidden = !showQ;
  q$(k, ".choices").hidden = !showQ;
  const hint = misses.length === 1 ? q.hint || (q.scene ? "看看圖，再試一次。" : "慢慢想，再試一次。") : "";
  q$(k, ".qhint").textContent = watch ? "答對了！看看戰場。" : hint;
  if (!showQ) return;
  q$(k, ".qscene").innerHTML = q.scene;
  const prompt = q.scene || q.full ? q.text : `${q.text} = ?`;
  q$(k, ".qtext").textContent = solved ? q.solved || (q.scene ? String(q.ans) : `${q.text} = ${q.ans}`) : prompt;
  q$(k, ".choices").innerHTML = q.choices.map((c, i) => {
    const missed = misses.includes(i), cls = missed ? "wrong" : solved && i === q.answer ? "right" : "";
    return `<button data-i="${i}" class="${cls}" ${missed || solved ? "disabled" : ""}>${c}</button>`;
  }).join("");
}

function answer(k, i) {
  const p = G.players[k];
  if (!G.on || G.phase !== "play" || p.wait > 0 || !p.q || p.misses.includes(i) || G.b.turrets[k].offer) return;
  if (i === p.q.answer) {
    if (!p.misses.length) p.firstTry++;
    p.wait = WATCH_S;
    play("correct");
    correct(G.b, k);
    handleEvents(takeEvents(G.b));
    renderTeam();
  } else {
    if (!p.misses.length) p.wrong++;
    p.misses.push(i);
    if (p.misses.length === 2) p.wait = SOLUTION_S;
    play("wrong");
  }
  const hadFocus = q$(k, ".choices").contains(document.activeElement);
  renderSide(k);
  if (hadFocus && !p.wait) q$(k, ".choices button:enabled")?.focus();
}

function pick(k, id) {
  if (G.phase !== "play" || G.players[k].wait > 0 || !choose(G.b, k, id)) return;
  G.players[k].pickT = 0;
  handleEvents(takeEvents(G.b));
}
function tickSide(k, dt) {
  const t = G.b.turrets[k], p = G.players[k];
  if (p.wait > 0) {
    p.wait = Math.max(0, p.wait - dt);
    if (p.wait === 0) {
      nextQ(k);
      if (t.offer) play("offer");
    }
    return;
  }
  // 升級卡顯示後太久沒選，就幫他選第一張。
  if (!t.offer) { p.pickT = 0; return; }
  p.pickT += dt;
  if (p.pickT > AUTO_PICK_S) pick(k, t.offer[0].id);
}

/* ---------- 特效 ---------- */
function handleEvents(events) {
  for (const e of events) {
    if (e.type === "ultimate") {
      if (e.combo) G.fx = G.fx.filter(f => f.type !== "ultimate");
      G.fx.push({ ...e, life: 1, age: 0 });
      play(e.combo ? "meteor" : "wave");
      renderPowers(); renderTeam();
    } else if (["pop", "dash", "spark", "portal", "power"].includes(e.type)) {
      G.fx.push({ ...e, life: e.type === "portal" ? 1.2 : 0.55, age: 0 });
      if (e.type === "portal") play("portal");
      if (e.type === "pop") play("ice");
    } else if (e.type === "bossMove") {
      G.fx.push({ ...e, life: 1.1, age: 0 });
      play("portal");
    } else if (e.type === "hatch") {
      if (e.level === 1) {
        const d = loadDuo();
        if (!d.dragons.includes(e.key)) { d.dragons.push(e.key); saveDuo(d); }
      }
      G.fx.push({ ...e, life: 1.4, age: 0 });
      play("offer");
    } else if (e.type === "breath" || e.type === "heal") {
      G.fx.push({ ...e, life: e.type === "heal" ? 1.2 : 0.65, age: 0 });
      if (e.type === "heal") { for (const k of [0, 1]) renderHearts(k); }
      else play(DRAGONS[e.key].sound);
    } else if (e.type === "team") {
      G.fx.push({ type: e.skill, ...castlePos(G.b), life: 0.8, age: 0, emblem: true });
      play(e.skill); renderTeam();
    }
    else if (e.type === "meteor" || e.type === "block") {
      G.fx.push({ ...e, life: 0.65, age: 0 });
      if (e.type === "block") { play("wave"); renderTeam(); }
    }
    else if (e.type in FX_COLOR) {
      G.fx.push({ ...e, life: FX_LIFE[e.type] ?? 0.25, age: 0 });
      play(e.type);
    }
    else if (e.type === "hit") { G.fx.push({ ...e, life: 0.2, age: 0 }); }
    else if (e.type === "kill") { G.fx.push({ type: "puff", x: e.x, y: e.y, boss: e.boss, life: 0.5, age: 0 }); play(e.boss ? "boss" : "kill"); }
    else if (e.type === "castle") { G.fx.push({ type: "ouch", life: 0.6, age: 0 }); play("castle"); for (const k of [0, 1]) renderHearts(k); }
    else if (e.type === "upgrade") {
      renderSide(e.p); play("upgrade");
      const c = e.card, id = c.kind === "atk" ? "atk" : c.kind === "spd" ? "spd" : c.w;
      flash(e.p, c.evolves?.length ? `<span class="evo-pop">✦ ${EVOLUTIONS[c.evolves[0]].name}！</span>` : icon(id, "ico big"));
    }
  }
}
function flash(k, text) {
  const f = q$(k, ".flash");
  f.innerHTML = text; f.classList.remove("go"); void f.offsetWidth; f.classList.add("go");
}

/* ---------- 畫戰場 ---------- */
const FX_COLOR = { arrow: "#6D4C41", laser: "#E53935", wave: "#7E57C2", bolt: "#FFD600", ice: "#4FC3F7", special: "#FF4081",
  bomb: "#F46624", vine: "#24814A", star: "#9643C8" };
const FX_LIFE = { wave: 0.5, special: 0.45, bomb: 0.48, vine: 0.4, star: 0.38 };
const BOSS_MOVES = { scorpion: "雙層金盾", kraken: "召喚水母", stag: "森林回血", titan: "準備衝刺" };
const TEAM_COLOR = { vortex: "#6535BA", meteor: "#AE400F", frost: "#08649C", ward: "#187660" };
function drawBreath(ctx, f, x, y, u, progress) {
  const color = DRAGONS[f.key].color;
  ctx.save();
  ctx.lineJoin = ctx.lineCap = "round";
  for (const [i, hit] of f.hits.entries()) {
    const [tx, ty] = toScreen(hit.x, hit.y);
    if (!i || !["FT", "IT"].includes(f.key)) {
      const path = new Path2D();
      path.moveTo(x, y);
      if (f.key === "TT") {
        for (let n = 1; n < 6; n++) {
          const off = n % 2 ? 0.08 : -0.08;
          path.lineTo(x + (tx-x)*n/6 + (ty-y)*off, y + (ty-y)*n/6 - (tx-x)*off);
        }
        path.lineTo(tx, ty);
        x = tx; y = ty;
      } else path.quadraticCurveTo((x + tx)/2 + u*0.06, (y + ty)/2 - u*0.05, tx, ty);
      ctx.strokeStyle = color; ctx.lineWidth = u * (f.key === "FF" ? 0.038 : 0.021); ctx.stroke(path);
      ctx.strokeStyle = "#fffbe3"; ctx.lineWidth *= 0.36; ctx.stroke(path);
    }
    const r = u * (0.02 + progress * (f.key === "FT" && !i ? 0.19 : 0.06));
    // 星雲龍同時打全場，遠處目標只留小光點，讓玩家仍能看清怪物。
    if (f.key === "IT" && i > 2) {
      ctx.fillStyle = color; ctx.beginPath(); ctx.arc(tx, ty, u * 0.018, 0, 2 * Math.PI); ctx.fill();
      continue;
    }
    if (f.key === "FF") drawBurst(ctx, "spark", tx, ty, u, progress, "#FF913E");
    if (f.key === "FI" || f.key === "II") {
      ctx.fillStyle = f.key === "FI" ? "#FF5987" : "#D5FDFF";
      ctx.font = `bold ${u * 0.07}px sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(f.key === "FI" ? "♥" : "❄", tx, ty);
    }
    ctx.beginPath(); ctx.arc(tx, ty, r, 0, 2*Math.PI);
    ctx.strokeStyle = color; ctx.lineWidth = u * 0.009; ctx.stroke();
    for (let j = 0; j < 6; j++) {
      const angle = j * Math.PI / 3 + progress;
      ctx.fillStyle = j % 2 ? "#fff" : color;
      ctx.beginPath(); ctx.arc(tx + r*Math.cos(angle), ty + r*Math.sin(angle), u * 0.009, 0, 7); ctx.fill();
    }
  }
  ctx.restore();
}

function draw(dt) {
  const cv = $("dField"), ctx = cv.getContext("2d"), W = cv.width, H = cv.height, b = G.b, u = G.L * G.dpr;
  ctx.clearRect(0, 0, W, H);
  // 草地和兩邊的地盤
  ctx.fillStyle = STAGES[b.stage].ground ?? "#CDEBC0"; ctx.fillRect(0, 0, W, H);
  for (const k of [0, 1]) {
    ctx.fillStyle = k ? "rgba(30,136,229,.08)" : "rgba(245,124,0,.08)";
    const [x0, y0] = toScreen(k ? 0.5 : 0, 0), [x1, y1] = toScreen(k ? 1 : 0.5, b.aspect);
    ctx.fillRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0));
  }
  ctx.fillStyle = "rgba(255,255,255,.35)";
  for (let i = 0; i < 18; i++) { const [x, y] = toScreen(((i * 0.37) % 1), ((i * 0.53) % 1) * b.aspect); ctx.beginPath(); ctx.arc(x, y, u * 0.012, 0, 7); ctx.fill(); }
  const realm = STAGES[b.stage].monster;
  if (STAGES[b.stage].charge) drawRealm(ctx, realm, W, H, reducedMotion.matches ? 0 : b.t);
  // 城堡
  const c = castlePos(b), [cx, cy] = toScreen(c.x, c.y), cs = u * 0.09;
  const ouch = G.fx.some((f) => f.type === "ouch");
  ctx.save(); ctx.translate(cx, cy);
  if (ouch && !reducedMotion.matches) ctx.translate((Math.random() - 0.5) * cs * 0.2, (Math.random() - 0.5) * cs * 0.2);
  ctx.fillStyle = ouch ? "#FFCDD2" : "#FFF3E0"; ctx.strokeStyle = "#8D6E63"; ctx.lineWidth = cs * 0.08;
  ctx.beginPath(); ctx.rect(-cs, -cs * 0.7, cs * 2, cs * 1.5); ctx.fill(); ctx.stroke();
  for (const tx of [-cs * 1.05, cs * 0.55]) { ctx.beginPath(); ctx.rect(tx, -cs * 1.2, cs * 0.5, cs * 2); ctx.fill(); ctx.stroke(); }
  ctx.fillStyle = "#A1887F"; ctx.beginPath(); ctx.arc(0, cs * 0.8, cs * 0.35, Math.PI, 0); ctx.rect(-cs * 0.35, cs * 0.8, cs * 0.7, 0.01); ctx.fill();
  ctx.fillStyle = "#E91E63"; ctx.beginPath(); ctx.moveTo(0, -cs * 1.6); ctx.lineTo(cs * 0.5, -cs * 1.4); ctx.lineTo(0, -cs * 1.2); ctx.fill();
  ctx.strokeStyle = "#5D4037"; ctx.lineWidth = cs * 0.06; ctx.beginPath(); ctx.moveTo(0, -cs * 0.7); ctx.lineTo(0, -cs * 1.6); ctx.stroke();
  ctx.restore();
  if (b.shield) {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const angle = (i + 0.5) * Math.PI / 3;
      const x = cx + Math.cos(angle) * cs * 1.95, y = cy + Math.sin(angle) * cs * 1.95;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath(); ctx.fillStyle = "rgba(85,234,191,.18)"; ctx.fill();
    ctx.strokeStyle = TEAM_COLOR.ward; ctx.lineWidth = cs * 0.12; ctx.stroke();
  }
  // 砲塔
  for (const t of b.turrets) {
    const [x, y] = toScreen(t.x, t.y), r = u * 0.045 + Object.keys(t.weapons).length * u * 0.004;
    ctx.fillStyle = t.charged ? COLORS[t.p] : "#656779"; ctx.strokeStyle = "#fff"; ctx.lineWidth = r * 0.18;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.font = `700 ${r * 0.9}px Fredoka, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const lv = Object.values(t.weapons).reduce((s, v) => s + v, 0) + t.atk + t.spd;
    ctx.fillText(t.charged ? String(lv) : "ϟ", x, y + r * 0.05);
  }
  // 怪物
  for (const m of b.monsters) {
    const [x, y] = toScreen(m.x, m.y), s = u * (m.boss ? 0.2 : m.small ? 0.064 : 0.095), bob = reducedMotion.matches ? 0 : Math.sin(m.wob) * s * 0.06;
    const img = IMG[m.kind];
    if (m.slow > 0) { ctx.fillStyle = "rgba(129,212,250,.55)"; ctx.beginPath(); ctx.arc(x, y, s * 0.6, 0, 7); ctx.fill(); }
    if (img && img.complete) ctx.drawImage(img, x - s / 2, y - s * 0.42 + bob, s, s * 0.83);
    if (m.bubble || m.charge > 0) {
      const radius = s * (m.bubble ? 0.54 : 0.5 + m.charge * 0.25);
      ctx.beginPath(); ctx.arc(x,y,radius,0,7);
      ctx.fillStyle = m.bubble ? "rgba(155,244,255,.24)" : "rgba(255,213,40,.25)"; ctx.fill();
      ctx.lineWidth = u * 0.007; ctx.strokeStyle = m.bubble ? "#F0FFFE" : "#FFBA00"; ctx.stroke();
      ctx.beginPath(); ctx.arc(x,y,radius*0.82,3.6,4.35); ctx.stroke();
    }
    if (m.root > 0) {
      ctx.strokeStyle = "#126C3A"; ctx.lineWidth = s * 0.09;
      ctx.beginPath(); ctx.ellipse(x, y + s * 0.22, s * 0.5, s * 0.13, -0.22, 0, 7); ctx.stroke();
      ctx.strokeStyle = "#BBF071"; ctx.lineWidth = s * 0.035; ctx.stroke();
    }
    if (m.frozen > 0) {
      ctx.fillStyle = "#D9FAFF"; ctx.strokeStyle = TEAM_COLOR.frost; ctx.lineWidth = u * 0.005;
      ctx.font = `bold ${s * 0.8}px sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.strokeText("❄", x, y); ctx.fillText("❄", x, y);
    }
    if (m.boss || m.hp < m.max) {
      ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.fillRect(x - s * 0.4, y - s * 0.55, s * 0.8, s * 0.08);
      ctx.fillStyle = m.boss ? "#E53935" : "#43A047"; ctx.fillRect(x - s * 0.4, y - s * 0.55, s * 0.8 * Math.max(0, m.hp / m.max), s * 0.08);
    }
  }
  // 小龍在城堡上空，蓄滿兩人的答題能量就長大。
  const egg = b.egg;
  // 直放時兩座砲塔在上下方，小龍改在右側，避開砲塔等級。
  const dx = G.land ? cx : cx + Math.min(W * 0.29, u * 0.235);
  const dy = cy - (G.land ? Math.min(H * 0.25, u * 0.23) : 0) + (reducedMotion.matches ? 0 : Math.sin(b.t * 3) * u * 0.01);
  if (egg?.level) {
    const img = dragonImages[egg.key], size = u * (0.119 + egg.level * 0.019);
    if (img.naturalWidth) ctx.drawImage(img, dx-size/2, dy-size*0.43, size, size*0.86);
  }
  // 特效
  for (const f of G.fx) {
    f.age += dt;
    const a = Math.max(0, 1 - f.age / f.life);
    const progress = reducedMotion.matches ? 1 : 1 - a;
    ctx.globalAlpha = a;
    if (f.type === "ultimate") {
      ctx.save();
      const r = u * (0.12 + progress * 0.55);
      for (const p of f.combo ? [0, 1] : [f.p]) {
        ctx.strokeStyle = COLORS[p]; ctx.lineWidth = u * 0.023;
        ctx.beginPath(); ctx.arc(cx, cy, r + (f.combo ? p * u * 0.04 : 0), 0, 2 * Math.PI); ctx.stroke();
        drawBurst(ctx, "power", cx, cy, u * 2, progress, COLORS[p]);
      }
      ctx.font = `bold ${Math.max(18 * G.dpr, u * 0.065)}px sans-serif`;
      ctx.textAlign = "center"; ctx.lineWidth = 5 * G.dpr;
      const label = f.combo ? "雙星接力！護盾開啟" : "星光大爆發！";
      ctx.strokeStyle = "#33235B"; ctx.fillStyle = "#FFEB8D";
      ctx.strokeText(label, cx, cy); ctx.fillText(label, cx, cy);
      ctx.restore();
    } else if (["pop","spark","portal","dash","power"].includes(f.type)) {
      const [x,y] = toScreen(f.x, f.y);
      drawBurst(ctx, f.type, x, y, u, progress, COLORS[f.p]);
    } else if (f.type === "bossMove") {
      const [x, y] = toScreen(f.x, f.y);
      drawBurst(ctx, "power", x, y, u, progress, f.kind === "stag" ? "#B5FF84" : "#FFE368");
      const tx = Math.max(48 * G.dpr, Math.min(W - 48 * G.dpr, x));
      const ty = Math.max(65 * G.dpr, Math.min(H - 60 * G.dpr, y - u * 0.13));
      ctx.save();
      ctx.font = `bold ${16 * G.dpr}px sans-serif`;
      ctx.textAlign = "center"; ctx.lineWidth = 4 * G.dpr;
      ctx.strokeStyle = "#302345"; ctx.fillStyle = "#FFF1AD";
      ctx.strokeText(BOSS_MOVES[f.kind], tx, ty);
      ctx.fillText(BOSS_MOVES[f.kind], tx, ty);
      ctx.restore();
    } else if (f.type === "breath") {
      drawBreath(ctx, f, dx, dy, u, progress);
    } else if (f.type === "hatch" || f.type === "heal") {
      const healing = f.type === "heal";
      const y = healing ? cy + u * (G.land ? 0.11 : 0.22)
        : Math.max(65 * G.dpr, (G.land ? dy : cy - u * 0.155) - u * (0.085 + progress * 0.04));
      const title = healing ? "♥ +1" : DRAGONS[f.key].name + (f.level === 1 ? " 出生！" : " 升到 " + f.level + " 級！");
      ctx.save();
      ctx.globalAlpha = Math.min(1, a * 2.5);
      ctx.font = `bold ${Math.max(G.dpr * 16, u * 0.05)}px sans-serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineWidth = 5 * G.dpr;
      ctx.strokeStyle = "#fff"; ctx.strokeText(title, cx, y);
      ctx.fillStyle = healing ? "#c52b59" : "#462770"; ctx.fillText(title, cx, y);
      ctx.restore();
    } else if (f.emblem || f.type === "block") {
      const block = f.type === "block", skill = block ? "ward" : f.type;
      const [x, y] = toScreen(f.x, f.y), r = u * (0.15 + progress * 0.13);
      ctx.strokeStyle = TEAM_COLOR[skill]; ctx.lineWidth = u * 0.01;
      ctx.beginPath();
      if (skill === "ward") {
        for (let i = 0; i < 6; i++) {
          const angle = (i + 0.5) * Math.PI / 3;
          ctx.lineTo(x + r * Math.cos(angle), y + r * Math.sin(angle));
        }
        ctx.closePath();
      } else ctx.arc(x, y, r, 0, 2 * Math.PI);
      ctx.stroke();
      if (skill === "vortex") drawVortex(ctx, x, y, u, progress);
      if (f.emblem) {
        // 兩座砲塔的光在城堡會合，再展開各自的星紋。
        for (const t of b.turrets) {
          const [tx, ty] = toScreen(t.x, t.y);
          ctx.strokeStyle = COLORS[t.p]; ctx.beginPath();
          ctx.moveTo(tx, ty); ctx.quadraticCurveTo(tx, y - r, x, y); ctx.stroke();
        }
        ctx.fillStyle = TEAM_COLOR[skill]; ctx.textBaseline = "middle"; ctx.textAlign = "center";
        ctx.font = `bold ${u * 0.052}px sans-serif`;
        for (let i = 0; i < 6; i++) {
          const angle = (i + progress * 0.5) * Math.PI / 3;
          ctx.fillText(TEAM_SKILLS[skill].icon, x + Math.cos(angle) * r, y + Math.sin(angle) * r);
        }
      }
      ctx.font = `bold ${Math.max(15 * G.dpr, u * 0.06)}px sans-serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineWidth = 4 * G.dpr;
      const label = block ? "擋住了！" : TEAM_SKILLS[skill].name;
      ctx.strokeStyle = "#FFF"; const labelY = egg?.level ? y + (G.land ? u * 0.11 : 0) : y - u * 0.15;
      ctx.strokeText(label, x, labelY);
      ctx.fillStyle = TEAM_COLOR[skill]; ctx.fillText(label, x, labelY);
    } else if (f.type === "meteor") {
      const [x, y] = toScreen(f.x, f.y);
      const flight = Math.max(0, 1 - progress * 2);
      const mx = x + flight * u * 0.22, my = y - flight * u * 0.32;
      const tail = ctx.createLinearGradient(mx, my, mx + u * 0.12, my - u * 0.18);
      tail.addColorStop(0, "#FF9D28"); tail.addColorStop(1, "rgba(255,183,59,0)");
      ctx.fillStyle = tail; ctx.beginPath(); ctx.moveTo(mx - u * 0.024, my);
      ctx.lineTo(mx + u * 0.12, my - u * 0.18); ctx.lineTo(mx + u * 0.024, my); ctx.fill();
      ctx.fillStyle = "#FFF4A9"; ctx.strokeStyle = TEAM_COLOR.meteor; ctx.lineWidth = u * 0.006;
      ctx.beginPath(); ctx.arc(mx, my, u * 0.023, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
      if (!flight) drawBurst(ctx, "spark", x, y, u, progress * 2 - 1, "#FFB226");
    } else if (f.type === "puff" || f.type === "hit") {
      const [x, y] = toScreen(f.x, f.y);
      const r = u * (f.boss ? 0.12 : f.type === "puff" ? 0.05 : 0.024) * (0.6 + progress);
      ctx.strokeStyle = f.weapon === "special" ? COLORS[f.by] : DRAGONS[f.weapon]?.color ?? FX_COLOR[f.weapon] ?? TEAM_COLOR[f.weapon] ?? "#FFF59D";
      ctx.lineWidth = u * (f.boss ? 0.012 : 0.005);
      ctx.beginPath();
      if (f.boss) ctx.arc(x, y, r, 0, Math.PI * 2);
      for (let i = 0; i < 6; i++) {
        const angle = i * Math.PI / 3;
        ctx.moveTo(x + Math.cos(angle) * r * 0.6, y + Math.sin(angle) * r * 0.6);
        ctx.lineTo(x + Math.cos(angle) * r, y + Math.sin(angle) * r);
      }
      ctx.stroke();
    } else if (f.type === "wave") {
      const [x, y] = toScreen(f.x, f.y);
      drawWave(ctx, x, y, u, f.r * u * progress);
    } else if (f.type === "ouch") {
      ctx.fillStyle = "rgba(229,57,53,.18)"; ctx.fillRect(0, 0, W, H);
    } else if (f.x1 !== undefined) {
      const [x1, y1] = toScreen(f.x1, f.y1), [x2, y2] = toScreen(f.x2, f.y2);
      drawShot(ctx, f, x1, y1, x2, y2, u, progress, f.type === "special" ? COLORS[f.p] : FX_COLOR[f.type]);
    }
    ctx.globalAlpha = 1;
  }
  G.fx = G.fx.filter((f) => f.age < f.life);
  // 只在整數比例改變時更新血條，避免每格重建畫面。
  const boss = b.monsters.find(m => m.boss);
  const percent = boss ? Math.ceil(boss.hp / boss.max * 100) : null;
  if (G.bossHP !== percent) {
    G.bossHP = percent;
    $("dBoss").hidden = !boss;
    if (boss) {
      $("dBoss").style.setProperty("--hp", percent + "%");
      $("dBoss").textContent = (STAGES[b.stage].bossName ?? "魔王") + " " + percent + "%";
    }
  }
}

/* ---------- 結束 ---------- */
function showMsg(k, html) { const m = q$(k, ".msg"); m.innerHTML = html; m.hidden = false; }
function hideMsg(k) { q$(k, ".msg").hidden = true; }

// 兩個人的成績各自記到自己的學習紀錄
function finishLog() {
  if (logged || !G.players.length) return;
  logged = true;
  const sec = (Date.now() - G.t0) / 1000;
  for (const p of G.players) {
    const total = p.firstTry + p.wrong;
    if (total > 0) logSessionAs(p.name, { id: `duo.${p.type.id}`, label: `一起守城堡・${p.type.name}`, correct: p.firstTry, total, sec });
  }
}

function stopGame(log = true) {
  if (G.on && log) finishLog();
  G.on = false;
  stopMusic();
  cancelAnimationFrame(G.raf);
  G.timers.forEach(clearTimeout); G.timers = [];
  if ($("duoPlay")) $("duoPlay").hidden = true;
  document.body.classList.remove("duo-on");
  try { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); } catch { /* 不支援就算了 */ }
  try { G.lock?.release(); } catch { /* 不支援就算了 */ }
  G.lock = null;
}

/* ---------- 操作 ---------- */
function bind() {
  if (bound) return;
  bound = true;
  $("dWeapons").innerHTML = Object.entries(WEAPONS).map(([id, w]) => {
    const evo = EVOLUTIONS[id];
    return `<div>${icon(id)}<b>${w.name}</b><small>${w.desc}</small>
      <small class="recipe">＋${WEAPONS[evo.partner].name} → ✦ ${evo.name}<br>${evo.desc}</small></div>`;
  }).join("");
  for (const i of [0, 1]) {
    $(`dName${i}`).onchange = (ev) => { setup[i].name = ev.target.value; setup[i].type = ""; renderSetup(); };
    $(`dType${i}`).addEventListener("click", (ev) => { const b = ev.target.closest("button"); if (b) { setup[i].type = b.dataset.v; renderSetup(); } });
    pane(i).addEventListener("click", (ev) => {
      const bonus = ev.target.closest("[data-bonus]");
      if (bonus && G.phase === "bonus" && collectBonus(G.b, i, +bonus.dataset.bonus)) {
        bonus.disabled = true; bonus.textContent = "✓";
        play("correct"); bonusStatus();
        return;
      }
      if (ev.target.closest(".ultimate") && G.phase === "play") {
        if (ultimate(G.b, i)) handleEvents(takeEvents(G.b));
        return;
      }
      const egg = ev.target.closest("[data-egg]");
      if (egg) return pickEgg(i, egg.dataset.egg);
      const c = ev.target.closest(".choices button");
      if (c) return answer(i, +c.dataset.i);
      const card = ev.target.closest("[data-card]");
      if (card) return pick(i, card.dataset.card);
      if (ev.target.closest(".rotbtn")) { const p = G.players[i]; p.rot = (p.rot + 90) % 360; p.autoRot = false; layout(); return; }
      const act = ev.target.closest("[data-act]")?.dataset.act;
      if (act === "again") { const st = G.b.state === "win" ? 0 : G.b.stage; stopGame(false); startStage = st; start(); }
      if (act === "exit") { stopGame(false); renderSetup(); }
    });
  }
  $("dStages").addEventListener("click", (ev) => { const b = ev.target.closest("button"); if (b && !b.disabled) { startStage = +b.dataset.v; renderSetup(); } });
  $("dHatch").onchange = renderBook;
  $("dStart").onclick = start;
  $("dSkills").addEventListener("click", (ev) => {
    const button = ev.target.closest("[data-skill]");
    if (!button) return;
    teamSkill = button.dataset.skill;
    for (const b of $("dSkills").children) b.setAttribute("aria-pressed", String(b === button));
  });
  const soundLabel = () => { const on = soundOn(); for (const id of ["dSound", "dSound2"]) { $(id).textContent = on ? "聲音：開" : "聲音：關"; $(id).setAttribute("aria-pressed", String(on)); } };
  for (const id of ["dSound", "dSound2"]) $(id).onclick = () => { unlock(); setSoundOn(!soundOn()); if (soundOn() && G.on && G.phase === "play") startMusic(); else if (!soundOn()) stopMusic(); soundLabel(); };
  soundLabel();
  $("dExit").onclick = () => { stopGame(); renderSetup(); };
  $("dPause").onclick = () => {
    if (!G.on) return;
    if (G.phase === "pause") {
      G.phase = G.b.bonus ? "bonus" : "play"; $("dPause").textContent = "暫停"; startMusic();
      if (G.b.bonus) renderBonus();
      else for (const k of [0, 1]) hideMsg(k);
    } else if (G.phase === "play" || G.phase === "bonus") {
      G.phase = "pause"; $("dPause").textContent = "繼續"; stopMusic();
      for (const k of [0, 1]) showMsg(k, "<b>暫停中</b><span>按中間的「繼續」接著玩。</span>");
    }
  };
  addEventListener("resize", () => { if (G.on) layout(); });
  addEventListener("keydown", (ev) => { if (G.on && ev.key === "Escape") { stopGame(); renderSetup(); } });
}
