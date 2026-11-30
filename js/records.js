import { REWARD_ACTIVITIES, REWARD_COINS } from "./rewards.js";
// 首頁的「今天的任務」和給家長看的「學習紀錄」頁。計算在 daily.js，存檔在 storage.js。
import { pickTasks, taskDone, allDone, streak, summarizeDays, summarizeItems, recentWrong } from "./daily.js";
import { activeProfile, clearLog, loadDaily, loadGrade, loadLog, loadProgress, loadTimes, saveDaily, today, loadRewards, recordRewardPayment } from "./storage.js";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const WEEK = ["日", "一", "二", "三", "四", "五", "六"];
const md = (d) => `${+d.slice(5, 7)}/${+d.slice(8, 10)}`;
const weekday = (d) => WEEK[new Date(`${d}T00:00:00`).getDay()];

/* ---------- 今天的任務（首頁） ---------- */
export function renderDaily() {
  renderRewards();
  const day = today(), daily = loadDaily(), log = loadLog();
  // 今天第一次打開時決定任務，之後整天不變；改了年級就重新排
  const grade = loadGrade();
  if (!daily[day] || (daily[day][0]?.g || "kinder") !== grade) {
    daily[day] = pickTasks(day, loadProgress(), { grade, timesStarted: Object.keys(loadTimes().stats).length > 0 });
    saveDaily(daily);
  }
  const tasks = daily[day], done = tasks.filter((t) => taskDone(t, log, day)).length;
  const run = streak(daily, log, day), finished = allDone(tasks, log, day);
  $("daily").innerHTML = `
    <div class="dhead"><h2>今天的任務</h2><span class="dchip">${run > 0 ? `連續完成 ${run} 天` : `完成 ${done} / ${tasks.length}`}</span></div>
    <ol class="tasks">${tasks.map((t) => {
      const ok = taskDone(t, log, day);
      return `<li class="${ok ? "done" : ""}"><span class="tmark" aria-hidden="true">${ok ? "✓" : ""}</span><span class="ttitle">${esc(t.title)}</span>${
        ok ? `<span class="tstate">完成了</span>` : `<a class="btn primary" href="${esc(t.href)}">開始</a>`}</li>`;
    }).join("")}</ol>
    <p class="${finished ? "dfinish" : "tip"}">${finished ? "今天的任務全部完成了，好棒！明天再來。" : (grade === "school" ? "每個任務做完一次就算完成，大約 10 分鐘。" : "每個任務做完 10 題就算完成，大約 10–15 分鐘。")}</p>`;
}

/* ---------- 學習紀錄（家長） ---------- */
export function renderParent() {
  renderRewards();
  const log = loadLog(), day = today();
  $("pWho").textContent = activeProfile();
  clearArmed = false;
  $("pClear").textContent = "清除這位家人的紀錄";
  $("pClearNote").textContent = "";

  const days = summarizeDays(log, day, 7), max = Math.max(10, ...days.map((d) => d.n));
  $("pDays").innerHTML = days.map((d) => {
    const acc = d.n ? Math.round((d.c / d.n) * 100) : 0;
    return `<div class="pday${d.d === day ? " today" : ""}">
      <span class="pnum">${d.n ? `${d.n} 題` : ""}</span>
      <div class="pcol"><i class="wrongpart" style="height:${((d.n - d.c) / max) * 100}%"></i><i class="rightpart" style="height:${(d.c / max) * 100}%"></i></div>
      <span class="plabel">${md(d.d)}<small>${d.d === day ? "今天" : `週${weekday(d.d)}`}</small></span>
      <span class="pacc">${d.n ? `${acc}%` : "—"}</span>
      <span class="pmin">${d.sec ? `${Math.max(1, Math.round(d.sec / 60))} 分` : ""}</span>
    </div>`;
  }).join("");
  const tot = days.reduce((s, d) => ({ n: s.n + d.n, c: s.c + d.c, sec: s.sec + d.sec, act: s.act + (d.n ? 1 : 0) }), { n: 0, c: 0, sec: 0, act: 0 });
  $("pSum").textContent = tot.n
    ? `這 7 天有 ${tot.act} 天練習，一共 ${tot.n} 題，答對率 ${Math.round((tot.c / tot.n) * 100)}%，大約 ${Math.max(1, Math.round(tot.sec / 60))} 分鐘。綠色是第一次就答對，橘色是答錯。`
    : "這 7 天還沒有練習紀錄。完成一次 10 題的練習就會出現在這裡。";

  const items = summarizeItems(log);
  $("pItems").innerHTML = items.length
    ? `<thead><tr><th>項目</th><th>次數</th><th>答對率</th><th>最近一次</th></tr></thead><tbody>${items.map((it) => `<tr>
        <td>${esc(it.label)}${it.flag === "weak" ? ` <span class="pill weak">要加強</span>` : it.flag === "strong" ? ` <span class="pill strong">很熟了</span>` : ""}</td>
        <td class="num">${it.times}</td><td class="num">${Math.round(it.acc * 100)}%</td><td class="num">${md(it.last)}</td></tr>`).join("")}</tbody>`
    : `<tbody><tr><td class="tip">還沒有紀錄。</td></tr></tbody>`;

  const wrong = recentWrong(log, 12);
  $("pWrong").innerHTML = wrong.length
    ? wrong.map((w) => `<li><b>${esc(w.q)}</b><small>${esc(w.label)}・${md(w.d)}</small></li>`).join("")
    : `<li class="tip">最近沒有答錯的題目。</li>`;
}

// 清除要按兩次，避免不小心按到
let clearArmed = false;
$("pClear").onclick = () => {
  if (!clearArmed) {
    clearArmed = true;
    $("pClear").textContent = "確定要清除嗎？再按一次";
    $("pClearNote").textContent = "只會清除練習紀錄和每日任務，星星會留著。";
    return;
  }
  clearLog();
  renderParent();
  $("pClearNote").textContent = "已經清除。";
};

/* ---------- 免登入；由大人核對後到英文網站手動加幣 ---------- */
let paymentArmed = "";
function renderRewards() {
  const rows = loadRewards(), row = rows[today()], count = row?.activities.length || 0;
  const pending = Object.entries(rows).filter(([, r]) => r.earnedAt && !r.paidAt).sort(([a], [b]) => a.localeCompare(b));
  const paid = Object.entries(rows).filter(([, r]) => r.paidAt).sort(([a], [b]) => b.localeCompare(a)).slice(0, 7);
  const html = `<h2>🪙 今天的金幣任務</h2>
    <p class="reward-stamps" aria-label="完成 ${Math.min(count, REWARD_ACTIVITIES)} / ${REWARD_ACTIVITIES} 種活動">${Array.from({ length: REWARD_ACTIVITIES }, (_, i) => `<span class="${i < count ? "earned" : ""}" aria-hidden="true">${i < count ? "★" : "☆"}</span>`).join("")}</p>
    <p>${row?.earnedAt ? (row.paidAt ? "今天的 100 金幣已由大人補發。明天再來！" : "集滿了！可以請大人補發 100 金幣。") : `完成 ${count} / ${REWARD_ACTIVITIES} 種活動，集滿可請大人補發 ${REWARD_COINS} 金幣。`}</p>
    <p class="tip">挑戰三種活動，集滿三格。簡單題不計，每天最多 100 金幣。</p>
    ${count ? `<ul>${row.activities.map(a => `<li>${esc(a.label)}</li>`).join("")}</ul>` : ""}
    <details><summary>大人補發紀錄${pending.length ? `（待補發 ${pending.length} 筆）` : ""}</summary>
    <p class="tip">每種至少 10 題，第一次答對率達 90%。幼兒數學和練習單須選普通或挑戰；珠算可做五的好朋友加法／減法／混合、十的好朋友；乘法可做普通或挑戰應用題。</p>
    <p class="tip">重玩、換難度不重複集星；各種練習單合計一種。每人每天最多 100 金幣，不追補更新前的紀錄。</p>
      <p>先到英文網站，確認是這位孩子，再手動加 100 金幣。加好後回這裡標記，每筆分開處理。</p>
      <p><a class="btn" href="https://kawaii-english-adventure-trial.pages.dev" target="_blank" rel="noopener">開啟英文學習網站 ↗</a></p>
      <p class="tip">這裡只記錄補發資格，不會自動把金幣加入英文錢包。資料留在目前平板／瀏覽器，清除網站資料會遺失。</p>
      ${pending.map(([d, r]) => `<div class="reward-payment"><b>${esc(d)}・${REWARD_COINS} 金幣</b><ul>${r.activities.map(a => `<li>${esc(a.label)}</li>`).join("")}</ul><button class="btn" type="button" data-reward-paid="${d}">大人：已補發這筆 100 金幣</button></div>`).join("") || '<p class="tip">目前沒有待補發獎勵。</p>'}
      ${paid.length ? `<p class="tip">最近已補發：${paid.map(([d]) => esc(d)).join("、")}</p>` : ""}
      <p class="tip" role="status" data-reward-status></p>
    </details>`;
  for (const id of ["homeRewards", "parentRewards"]) $(id).innerHTML = html;
  paymentArmed = "";
}
for (const id of ["homeRewards", "parentRewards"]) {
  $(id).addEventListener("click", ev => {
    const button = ev.target.closest("[data-reward-paid]");
    if (!button) return;
    const day = button.dataset.rewardPaid, scope = $(id);
    if (loadRewards()[day]?.paidAt) { renderRewards(); return; }
    if (paymentArmed !== day) {
      paymentArmed = day;
      for (const other of scope.querySelectorAll("[data-reward-paid]")) other.textContent = "大人：已補發這筆 100 金幣";
      button.textContent = "確認已加到英文錢包？再按一次";
      scope.querySelector("[data-reward-status]").textContent = "只有大人已在英文網站加好金幣，才按第二次。";
      return;
    }
    if (!recordRewardPayment(day)) {
      scope.querySelector("[data-reward-status]").textContent = "沒有儲存成功，請重新整理確認；請勿再次加幣。";
      return;
    }
    renderRewards();
    const details = $(id).querySelector("details");
    details.open = true;
    $(id).querySelector("[data-reward-status]").textContent = "已記錄補發。這個按鈕不會再加一次金幣。";
  });
}
