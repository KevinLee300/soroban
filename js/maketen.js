import { loadProgress, saveStars } from "./storage.js";
import { canSpeak, speak, stopSpeak } from "./speech.js";

// 前三題固定右邊的數量，後三題換數量、換順序，讓孩子先預測要搬幾顆。
export const rounds = [[9, 6], [8, 6], [7, 6], [8, 4], [7, 5], [9, 5]];
export function tenFrame(stage, moved) {
  const [a, b] = rounds[stage], friend = 10 - a;
  const taken = Math.max(0, Math.min(friend, moved));
  return { a, b, friend, left: a + taken, right: b - taken, missing: friend - taken, total: a + b };
}

const apple = green => `<svg class="ten-fruit" viewBox="0 0 64 64" aria-hidden="true">
  <path d="M32 23Q34 13 28 6" fill="none" stroke="#794227" stroke-width="5" stroke-linecap="round"/>
  <path d="M33 14Q36 1 53 4Q48 18 33 14Z" fill="#368550" stroke="#226038" stroke-width="1.5"/>
  <path d="M32 20C6 6 1 35 13 52Q21 64 32 58Q45 64 52 51C65 29 54 8 32 20Z" fill="${green ? "#94cf3f" : "#ff594b"}" stroke="${green ? "#487523" : "#b33532"}" stroke-width="2.6"/>
  <path d="M11 37Q25 65 55 38Q49 63 32 56Q16 63 11 37" fill="${green ? "#6cab24" : "#e4343d"}"/>
  <path d="M15 30Q16 25 22 24" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="4.5" stroke-linecap="round"/>
  <g fill="#482d23"><ellipse cx="23" cy="37" rx="2.3" ry="3.1"/><ellipse cx="41" cy="37" rx="2.3" ry="3.1"/></g>
  <path d="M28 41Q32 46 36 41" fill="none" stroke="#482d23" stroke-width="2.4" stroke-linecap="round"/>
</svg>`;

const key = i => "play.ten." + i;
export function renderTen(host) {
  const progress = loadProgress();
  let stage = Math.max(0, rounds.findIndex((_, i) => !progress[key(i)]));
  let moved, phase, drag;
  host.innerHTML = `<div class="ten">
    <a class="back" href="#math">← 回幼兒數學</a>
    <div class="ten-head"><h1>湊十好朋友</h1><button type="button" class="btn" data-hear ${canSpeak ? "" : "hidden"}>🔊 聽一聽</button></div>
    <div class="ten-nav" role="group" aria-label="選擇練習題"></div>
    <section class="ten-board">
      <div class="ten-sum"></div>
      <div class="ten-field">
        <div class="ten-left"><b></b><div class="ten-box"></div></div>
        <div class="ten-direction" aria-hidden="true"></div>
        <div class="ten-right"><b></b><div class="ten-pile"></div></div>
      </div>
      <div class="ten-lesson" role="status"></div>
      <div class="ten-actions"></div>
    </section>
    <div class="ten-foot"><button class="btn" data-reset>↺ 重來</button><button class="btn" data-undo>退回一顆</button></div>
  </div>`;
  const find = selector => host.querySelector(selector);
  const box = find(".ten-box"), pile = find(".ten-pile"), lesson = find(".ten-lesson");
  const actions = find(".ten-actions"), nav = find(".ten-nav");
  function start(i) {
    stage = i;
    phase = i < 3 ? "move" : "guess";
    moved = 0;
    draw();
  }
  function draw() {
    stopSpeak();
    drag = null;
    const { a, b, friend, left, right, missing, total } = tenFrame(stage, moved);
    const won = phase === "done", full = !missing, moving = phase === "move";
    nav.innerHTML = rounds.map(([x, y], i) => `<button aria-pressed="${i === stage}" data-stage="${i}">${progress[key(i)] ? "✓ " : ""}${x}＋${y}</button>`).join("");
    find(".ten-sum").innerHTML = `<small>${stage < 3 ? "跟著做" : "自己試試"} ・ ${stage + 1} / ${rounds.length}</small>
      <strong>${a} ＋ ${b} ＝ ${won ? total : "？"}</strong>`;
    find(".ten-left b").textContent = full ? "湊滿 10！" : left + " 顆";
    find(".ten-right b").textContent = (moved ? "剩 " : "") + right + " 顆";
    find(".ten-direction").innerHTML = moving ? `<span>←</span>${stage < 3 ? "還差 " + missing : ""}` : "＋";
    box.classList.toggle("full", full);
    box.innerHTML = Array.from({length:10}, (_,i) =>
      i < left ? `<span class="${i >= a ? "ten-new" : ""}">${apple(i >= a)}</span>` : '<span class="ten-empty"></span>').join("");
    pile.innerHTML = Array.from({length:right}, (_, i) =>
      moving ? `<button aria-label="搬第 ${i + 1} 顆青蘋果到左邊">${apple(true)}</button>` : `<span>${apple(true)}</span>`).join("");
    find("[data-undo]").disabled = !moved || won;
    actions.innerHTML = "";
    const choices = nums => nums.map(n => `<button class="btn" data-answer="${n}">${n}</button>`).join("");
    if (phase === "guess") {
      lesson.innerHTML = `<b>${a} 的好朋友是誰？</b><span>數一數左邊的空格，還要幾顆才是 10？</span>`;
      actions.innerHTML = choices([1, 2, 3]);
    } else if (moving) {
      lesson.innerHTML = `<b>${a} 的好朋友是 ${friend}，${a} ＋ ${friend} ＝ 10</b>
        <span>${moved ? "已搬 " + moved + " 顆，再搬 " + missing + " 顆。" : "把右邊的青蘋果拖到左邊空格，點一下也可以。"}</span>`;
    } else {
      lesson.innerHTML = `<b>${b} 顆分成 ${friend} 顆和 ${right} 顆</b>
        <span>${a} ＋ ${friend} ＝ 10，右邊還有 ${right} 顆。</span>
        <strong>${a} ＋ ${b} ＝ 10 ＋ ${right} ＝ ${won ? total : "？"}</strong>`;
      if (won) {
        lesson.innerHTML += `<span>答對了！一個十和 ${right} 個一，合起來是 ${total}。</span>`;
        actions.innerHTML = `<button class="btn primary" data-next>${stage === rounds.length - 1 ? "從頭再玩" : "下一題 →"}</button>`;
      } else {
        actions.innerHTML = choices([0, 1, 2].map(i => total - ((stage + 1) % 3) + i));
      }
    }
  }

  function transfer() {
    if (phase !== "move") return;
    moved++;
    if (!tenFrame(stage, moved).missing) phase = "sum";
    draw();
  }
  function release() {
    if (!drag) return;
    const { el, id } = drag;
    drag = null;
    el.removeAttribute("style");
    el.classList.remove("moving");
    box.classList.remove("target");
    if (el.hasPointerCapture(id)) el.releasePointerCapture(id);
  }
  function overBox(e) {
    const r = box.getBoundingClientRect();
    return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
  }
  pile.onpointerdown = e => {
    const el = e.target.closest("button");
    if (!el || drag || !e.isPrimary || e.button !== 0) return;
    drag = { el, id:e.pointerId, x:e.clientX, y:e.clientY, far:false };
    el.setPointerCapture(e.pointerId);
  };
  pile.onpointermove = e => {
    if (drag?.id !== e.pointerId) return;
    const x = e.clientX - drag.x, y = e.clientY - drag.y;
    if (!drag.far && Math.hypot(x, y) < 7) return;
    drag.far = true;
    drag.el.classList.add("moving");
    drag.el.style.transform = `translate(${x}px, ${y}px) scale(1.12)`;
    box.classList.toggle("target", overBox(e));
  };
  pile.onpointerup = e => {
    if (drag?.id !== e.pointerId) return;
    const tap = !drag.far && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 7;
    release();
    if (tap || overBox(e)) transfer();
  };
  pile.onpointercancel = pile.onlostpointercapture = e => { if (drag?.id === e.pointerId) release(); };
  // 觸控／滑鼠已由 pointerup 處理，鍵盤和輔具的 click 只搬一顆。
  pile.onclick = e => {
    if (e.detail !== 0 || !e.target.closest("button")) return;
    transfer();
    (pile.querySelector("button") || actions.querySelector("button"))?.focus();
  };
  nav.onclick = e => {
    const b = e.target.closest("[data-stage]");
    if (b) start(+b.dataset.stage);
  };
  find("[data-reset]").onclick = () => start(stage);
  find("[data-undo]").onclick = () => {
    if (!moved || phase === "done") return;
    moved--;
    phase = "move";
    draw();
  };
  find("[data-hear]").onclick = () => speak(lesson.innerText.replaceAll("＋", "加").replaceAll("＝", "等於").replace("等於 ？", "等於多少？"));
  actions.onclick = e => {
    const button = e.target.closest("button");
    if (!button) return;
    if (button.hasAttribute("data-next")) return start((stage + 1) % rounds.length);
    const { friend, total, right } = tenFrame(stage, moved);
    const guessing = phase === "guess";
    if (+button.dataset.answer !== (guessing ? friend : total)) {
      button.disabled = true;
      const hint = guessing ? "再數一次左邊的空格。" : `從 10 往後數 ${right} 下，再試試看。`;
      lesson.querySelector("span").textContent = hint;
      speak(hint);
      return;
    }
    phase = guessing ? "move" : "done";
    if (!guessing) progress[key(stage)] = saveStars(key(stage), 1);
    draw();
    (pile.querySelector("button") || actions.querySelector("button"))?.focus();
  };
  start(stage);
}
