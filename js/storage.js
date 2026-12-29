import { addRewardSession, markRewardPaid } from "./rewards.js";

const KEY = "soroban.progress.v1";
const PROFILES = "soroban.profiles.v1";
const ACTIVE = "soroban.activeProfile.v1";

export function loadProfiles() {
  try {
    const names = JSON.parse(localStorage.getItem(PROFILES));
    return Array.isArray(names) && names.length ? names : ["我"];
  } catch { return ["我"]; }
}

export function activeProfile() {
  const names = loadProfiles();
  try {
    const name = localStorage.getItem(ACTIVE);
    return names.includes(name) ? name : names[0];
  } catch { return names[0]; }
}

export function selectProfile(name) {
  if (!loadProfiles().includes(name)) return;
  try { localStorage.setItem(ACTIVE, name); } catch { /* Storage may be unavailable. */ }
}

export function addProfile(name) {
  name = name.trim();
  if (!name || name.length > 20) return false;
  const names = loadProfiles();
  if (names.includes(name)) return false;
  names.push(name);
  try {
    localStorage.setItem(PROFILES, JSON.stringify(names));
    localStorage.setItem(ACTIVE, name);
    return true;
  } catch { return false; }
}

// Keep existing progress for the original default profile.
const progressKey = () => activeProfile() === "我" ? KEY : `${KEY}.${encodeURIComponent(activeProfile())}`;

export function loadProgress() {
  try { return JSON.parse(localStorage.getItem(progressKey())) || {}; } catch { return {}; }
}

export function saveStars(levelId, stars) {
  const p = loadProgress();
  if (stars > (p[levelId] || 0)) p[levelId] = stars;
  try { localStorage.setItem(progressKey(), JSON.stringify(p)); } catch { /* Storage may be unavailable. */ }
  return p[levelId] || 0;
}

/* ---------- 學習紀錄與每日任務（每位家人分開存） ---------- */
const LOG = "soroban.log.v1";
const DAILY = "soroban.daily.v1";
const scoped = (base) => (activeProfile() === "我" ? base : `${base}.${encodeURIComponent(activeProfile())}`);

// 每回各自保存，重做一回不會改到其他回或其他家人。
const reviewKey = id => scoped("soroban.review.v1." + id);
export function loadReview(id) {
  try {
    const data = JSON.parse(localStorage.getItem(reviewKey(id)));
    if (Number.isInteger(data?.done) && data.done >= 0 && data.done <= 10 &&
        Array.isArray(data.missed) && data.missed.every(i => Number.isInteger(i) && i >= 0 && i <= data.done && i < 10) &&
        Number.isFinite(data.sec) && data.sec >= 0) return data;
  } catch { /* 使用空白紀錄 */ }
  return { done: 0, missed: [], sec: 0 };
}
export function saveReview(id, progress) {
  try { localStorage.setItem(reviewKey(id), JSON.stringify(progress)); } catch { /* 本回仍可繼續 */ }
}

// 第一次打開時，合併舊版各回進度和完成過的練習。空清單也要保存，避免又匯入已經學會的題目。
const mistakesKey = () => scoped("soroban.reviewMistakes.v1");
const validMistake = id => typeof id === "string" && /^(clock|times)\.([1-9]|[12]\d|30)$/.test(id);
export function loadMistakes() {
  try {
    const saved = JSON.parse(localStorage.getItem(mistakesKey()));
    if (Array.isArray(saved)) return [...new Set(saved.filter(validMistake))];
  } catch { /* 從已存的練習還原 */ }
  const ids = new Set();
  for (const subject of ["clock","times"]) {
    for (let r=1; r<=3; r++) {
      const progress = loadReview(`review.${subject}.${r}`);
      for (const i of progress.missed) ids.add(subject + "." + ((r-1)*10+i+1));
    }
  }
  for (const entry of loadLog()) {
    const match = /^review\.(clock|times)\.([123])$/.exec(entry?.id);
    if (!match || !Array.isArray(entry.w)) continue;
    for (const text of entry.w) {
      const n = Number(/^第\s*(\d+)\s*題/.exec(text)?.[1]);
      if (Math.ceil(n/10) === Number(match[2])) ids.add(match[1] + "." + n);
    }
  }
  saveMistakes([...ids]);
  return [...ids];
}
function saveMistakes(ids) {
  try { localStorage.setItem(mistakesKey(),JSON.stringify(ids)); } catch { /* 仍可完成本次練習 */ }
}
export function updateMistake(id, mastered = false) {
  if (!validMistake(id)) return;
  const ids = loadMistakes().filter(item => item !== id);
  if (!mastered) ids.push(id);
  saveMistakes(ids);
}

// 今天的日期（用這台裝置的時區），格式 2026-11-17
export function today(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function loadLog() {
  try { const a = JSON.parse(localStorage.getItem(scoped(LOG))); return Array.isArray(a) ? a : []; } catch { return []; }
}

// 完成一次練習就記一筆：{ d 日期, t 時間, id 項目代號, label 項目名稱, c 答對, n 題數, sec 花幾秒, w 答錯的題目 }
export function logSession({ id, label, correct, total, sec = 0, wrong = [] }) {
  const log = loadLog();
  const entry = { d: today(), t: Date.now(), id: String(id), label, c: correct, n: total, sec: Math.max(0, Math.round(sec)), w: wrong.slice(0, 10) };
  log.push(entry);
  const rewards = loadRewards();
  const next = addRewardSession(rewards, entry);
  if (next !== rewards) saveRewards(next);
  while (log.length > 500) log.shift();
  try { localStorage.setItem(scoped(LOG), JSON.stringify(log)); } catch { /* Storage may be unavailable. */ }
}

export function clearLog() {
  try { localStorage.removeItem(scoped(LOG)); localStorage.removeItem(scoped(DAILY)); } catch { /* Storage may be unavailable. */ }
}

// 每日任務：{ "2026-11-17": [任務, 任務, 任務] }，只留最近 60 天
export function loadDaily() {
  try { return JSON.parse(localStorage.getItem(scoped(DAILY))) || {}; } catch { return {}; }
}
export function saveDaily(daily) {
  const keep = Object.fromEntries(Object.entries(daily).sort().slice(-60));
  try { localStorage.setItem(scoped(DAILY), JSON.stringify(keep)); } catch { /* Storage may be unavailable. */ }
}

/* ---------- 九九乘法的熟練度（每位家人分開存） ---------- */
// { stats: { "7x8": { c, w, streak, ms, d } }, best60: 60 秒挑戰的最高紀錄 }
const TIMES = "soroban.times.v1";
export function loadTimes() {
  try {
    const t = JSON.parse(localStorage.getItem(scoped(TIMES))) || {};
    return { stats: t.stats || {}, best60: t.best60 || 0 };
  } catch { return { stats: {}, best60: 0 }; }
}
export function saveTimes(times) {
  try { localStorage.setItem(scoped(TIMES), JSON.stringify(times)); } catch { /* Storage may be unavailable. */ }
}

/* ---------- 年級（每位家人分開存）：決定每日任務排什麼 ---------- */
// "kinder" 幼兒園（幼兒數學＋珠算）、"school" 國小（九九乘法）
const GRADE = "soroban.grade.v1";
export function loadGrade() {
  try { return localStorage.getItem(scoped(GRADE)) === "school" ? "school" : "kinder"; } catch { return "kinder"; }
}
export function saveGrade(grade) {
  try { localStorage.setItem(scoped(GRADE), grade === "school" ? "school" : "kinder"); } catch { /* Storage may be unavailable. */ }
}

/* ---------- 兩個人一起玩 ---------- */
// 一起守城堡打到第幾關（整台裝置共用，不分家人）
const DUO = "soroban.duo.v1";
export function loadDuo() {
  try { const d = JSON.parse(localStorage.getItem(DUO)) || {}; return { best: d.best || 0, dragons: Array.isArray(d.dragons) ? d.dragons : [] }; } catch { return { best: 0, dragons: [] }; }
}
export function saveDuo(d) {
  try { localStorage.setItem(DUO, JSON.stringify({ best: d.best || 0, dragons: d.dragons ?? loadDuo().dragons })); } catch { /* Storage may be unavailable. */ }
}
// 把成績記到指定家人的學習紀錄（兩個人一起玩時，各記各的）
export function logSessionAs(name, entry) {
  const keep = activeProfile();
  if (name === keep || !loadProfiles().includes(name)) { logSession(entry); return; }
  try { localStorage.setItem(ACTIVE, name); logSession(entry); } finally { try { localStorage.setItem(ACTIVE, keep); } catch { /* 存不了就算了 */ } }
}

/* ---------- 每日獎勵：清除學習紀錄不會重設已領資格 ---------- */
const REWARDS = "soroban.rewards.v1";
export function loadRewards() {
  try {
    const value = JSON.parse(localStorage.getItem(scoped(REWARDS))) || {};
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    return Object.fromEntries(Object.entries(value).filter(([day, row]) =>
      /^\d{4}-\d{2}-\d{2}$/.test(day) && row && Array.isArray(row.activities) &&
      row.activities.every(a => a && typeof a.id === "string" && typeof a.label === "string") &&
      Number.isFinite(row.earnedAt) && Number.isFinite(row.paidAt)));
  } catch { return {}; }
}
function saveRewards(value) {
  try { localStorage.setItem(scoped(REWARDS), JSON.stringify(value)); return true; }
  catch { return false; }
}
export function recordRewardPayment(day) {
  const rows = loadRewards(), next = markRewardPaid(rows, day, Date.now());
  return next !== rows && saveRewards(next);
}
