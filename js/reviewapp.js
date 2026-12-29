import { subjects, rounds, checkAnswer, mistakeBatch } from "./review.js";
import { handAngles } from "./clocklesson.js";
import { activeProfile, loadReview, saveReview, logSession, loadMistakes, updateMistake } from "./storage.js";

const home = "#review";
const mistakes = "#review-wrong";
const route = (subject, round) => home + "-" + subject + "-" + round;
const key = (subject, round) => "review." + subject + "." + round;
const clockArt = `<circle cx="33" cy="33" r="26" fill="var(--panel)" stroke="currentColor" stroke-width="4"/>
  <path d="M33 12v3m21 18h-3M33 54v-3M12 33h3M33 20v13l12 6" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>
  <circle cx="33" cy="33" r="4" fill="var(--glow)"/>`;
const dotsArt = Array.from({ length: 9 }, (_, i) =>
  `<circle cx="${15+i%3*18}" cy="${15+Math.floor(i/3)*18}" r="7" fill="${i===4 ? "var(--glow)" : "currentColor"}"/>`).join("");

function menu(host) {
  const pending = loadMistakes();
  host.innerHTML = `<a class="back" href="#home">← 回首頁</a>
    <div><h1>小二上學期期末考複習</h1>
    <p class="lead">一次練 10 題，答錯可以看提示再試。休息後也能接著做。</p></div>
    <a class="catalog-entry" href="${mistakes}"><span><b>錯題加強練習</b>
      <small>${pending.length ? `時鐘 ${countFor(pending,"clock")} 題・九九乘法 ${countFor(pending,"times")} 題` : "答錯的題目會自動收在這裡。"}</small></span>→</a>
    <div class="rv-books">${Object.entries(subjects).map(([subject, book]) => {
      const counts = book.rounds.map((_,i) => loadReview(key(subject,i+1)).done);
      return `<section class="rv-book" data-book="${subject}">
        <header><svg viewBox="0 0 66 66" aria-hidden="true">${subject==="clock" ? clockArt : dotsArt}</svg>
          <div><h2>${book.title}</h2>已完成 ${counts.reduce((a,b) => a+b,0)} / 30 題</div></header>
        ${book.rounds.map((title,i) => {
          const done = counts[i];
          return `<a href="${route(subject,i+1)}"><span>第 ${i+1} 回　題號 ${i*10+1}～${i*10+10}</span>
            <b>${title}</b><strong>${done === 10 ? "✓ 完成" : done ? "繼續" : "開始"} →</strong>
            <progress max="10" value="${done}" aria-label="完成 ${done} 題"></progress></a>`;
        }).join("")}</section>`;
    }).join("")}</div>`;
}

const countFor = (ids,subject) => ids.filter(id => id.startsWith(subject + ".")).length;

function mistakeMenu(host) {
  const ids = loadMistakes();
  const showBoth = countFor(ids,"clock") && countFor(ids,"times");
  host.innerHTML = `<div class="rv-menu-nav"><a class="back" href="${home}">← 回複習單元</a>
    <a class="back" href="#home"><span data-player></span>・換人</a></div>
    <div><h1>錯題加強練習</h1>
      <p class="lead">${ids.length ? "一次最多 10 題。自己一次答對，就移出清單。用過提示或重試的題目，下次再練。" :
        "目前沒有待練的題目。做期末複習時，答錯的題目會自動放到這裡。"}</p></div>
    ${showBoth ? `<a class="catalog-entry" href="${mistakes}-all"><span><b>兩科一起練</b><small>時鐘和九九乘法輪流出題</small></span>練 ${Math.min(ids.length,10)} 題 →</a>` : ""}
    <div class="rv-books">${Object.entries(subjects).map(([subject,book]) => {
      const numbers = ids.filter(id => id.startsWith(subject + ".")).map(id => Number(id.split(".")[1])).sort((a,b) => a-b);
      return `<section class="rv-book rv-mistakes" data-book="${subject}">
        <header><svg viewBox="0 0 66 66" aria-hidden="true">${subject==="clock" ? clockArt : dotsArt}</svg>
          <div><h2>${book.title}</h2>${numbers.length ? `還有 ${numbers.length} 題可以練` : "目前沒有待練題目"}</div></header>
        ${book.rounds.map((name,i) => {
          const group = numbers.filter(n => Math.ceil(n/10)===i+1);
          return group.length ? `<div><b>${name}</b><span>第 ${group.join("、")} 題</span></div>` : "";
        }).join("")}
        <a href="${numbers.length ? mistakes+"-"+subject : route(subject,1)}"><b>${numbers.length ? "練習錯題" : "回到第一回"}</b>
          <strong>${numbers.length ? Math.min(numbers.length,10)+" 題 " : ""}→</strong></a>
      </section>`;
    }).join("")}</div>`;
  host.querySelector("[data-player]").textContent = activeProfile();
}

const dialMarks = Array.from({length:60}, (_, i) => {
  const angle = i*Math.PI/30;
  const tick = `<path d="M120 9v${i%5 ? 5 : 10}" transform="rotate(${6*i} 120 120)" stroke="currentColor" stroke-width="${i%5 ? 1.2 : 3}"/>`;
  return tick + (i%5 ? "" : `<text x="${120+85*Math.sin(angle)}" y="${120-85*Math.cos(angle)}" dy=".35em">${i/5||12}</text>`);
}).join("");

function clock(h,m,set) {
  const { ha, ma } = handAngles(h,m);
  const hand = (angle, length, width, color) => `<g transform="rotate(${angle} 120 120)">
    <path d="M120 126V${120-length+6}" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>
    <path d="M120 ${120-length}l${width} 11h-${2*width}Z" fill="${color}"/></g>`;
  return `<svg class="rv-clock" viewBox="0 0 240 240" role="img" aria-label="${set ? "點鐘面上的數字撥指針" : "請看長針和短針"}">
    <circle cx="120" cy="120" r="116" stroke="var(--rv)" stroke-width="5" fill="var(--panel)"/>
    <g text-anchor="middle" fill="currentColor">${dialMarks}</g>
    ${hand(ha,52,7,"var(--ink)")}${hand(ma,m%5 ? 104 : 73,4,"var(--plus)")}
    <circle cx="120" cy="120" r="6" fill="var(--ink)"/><circle cx="120" cy="120" r="3" fill="var(--glow)"/></svg>`;
}

function hintGrid(q) {
  if (!q.groups) return "";
  const [a,b] = q.groups;
  return `<div class="rv-dots" aria-label="${b} 排，每排 ${a} 個" style="--cols:${a}">${"<i></i>".repeat(a*b)}</div>`;
}

export function renderReview(subject, round, mode) {
  const host = document.getElementById("view-review");
  host.onclick = null;
  if (mode==="wrong") return mistakeMenu(host);
  if (!subject && !mode) return menu(host);
  const items = mode ? mistakeBatch(loadMistakes(),mode) :
    rounds[subject][round-1].map((q,i) => ({q,subject,round,number:(round-1)*10+i+1}));
  if (!items.length) return mistakeMenu(host);
  const id = mode ? "review.wrong."+mode : key(subject,round);
  let progress = mode ? {done:0,missed:[],sec:0} : loadReview(id);
  let mastered = 0;
  const back = mode ? '<a class="back" href="#review-wrong">← 回錯題清單</a>' : '<a class="back" href="#review">← 回複習單元</a>';
  const frame = content => {
    const current = items[Math.min(progress.done,items.length-1)];
    host.innerHTML = back + `<section class="rv-page" data-book="${current.subject}">${content}</section>`;
    window.scrollTo(0,0);
  };
  function finish() {
    const pending = loadMistakes();
    if (mode) {
      frame(`<div class="rv-finish"><div class="rv-medal">✓</div>
        <h1>練完 ${items.length} 題了！</h1>
        <p>${mastered ? `自己一次答對了 ${mastered} 題！` : "你把這一組都解開了！"}
        ${items.length>mastered ? "再試才答對或看過提示的題目，留著下次練。" : ""}</p>
        <div class="ctrls">${pending.length ? `<a class="btn primary" href="${mistakes}">回錯題清單（${pending.length} 題）</a>` : "<b>全部都學會了！</b>"}
        <a class="btn" href="${home}">回複習單元</a></div></div>`);
      host.onclick = null;
      return;
    }
    const next = round < 3 ? route(subject,round+1) : subject==="clock" ? route("times",1) : home;
    frame(`<div class="rv-finish"><div class="rv-medal">✓</div>
      <p>${subjects[subject].title}・第 ${round} 回</p><h1>10 題都完成了！</h1>
      <p>${progress.missed.length ? "你有再試一次，把難題也解開了！" : "每一題都一次答對了！"}</p>
      <div class="ctrls"><button class="btn" data-again>再練這一回</button>
      ${pending.length ? `<a class="btn" href="${mistakes}">錯題加強練習</a>` : ""}
      <a class="btn primary" href="${next}">${round<3 ? "下一回" : subject==="clock" ? "練九九乘法" : "回複習單元"} →</a></div></div>`);
    host.onclick = event => {
      if (!event.target.closest("[data-again]")) return;
      progress = { done:0, missed:[], sec:0 };
      saveReview(id,progress);
      question();
    };
  }
  function question() {
    const i = progress.done, item = items[i], {q,number} = item;
    const book = subjects[item.subject], title = book.rounds[item.round-1];
    const mistakeId = item.subject+"."+number;
    const values = q.set ? ["12","0"] : q.answer.map(() => "");
    let active = 0, part = "", tries = progress.missed.includes(i) ? 1 : 0;
    let checked = null, solved = false, replace = true, usedHint = false;
    const started = Date.now();
    const shortTitle = mode ? `錯題加強・${book.title} ${i+1}/${items.length}` : `${book.title}・第 ${round} 回`;
    const options = (names, attr) => names.map(s => `<button class="btn" ${attr}="${s}">${s}</button>`).join("");
    const labels = q.form.includes("時") ? ["幾時","幾分"] : values.length===3 ? ["每組數量","有幾組","總數"] : ["答案"];
    const slots = q.form.split("#").map((s,j) => s + (j<values.length ?
      `<button class="btn rv-slot" data-slot="${j}" aria-label="${labels[j]}"></button>` : "")).join("");
    const keypad = `<div class="rv-pad">${options([1,2,3,4,5,6,7,8,9,"清除",0,"退格"],"data-key")}</div>`;
    frame(`<div class="rv-row"><b>${shortTitle}　${title}</b><span>第 ${number} 題</span></div>
      <div class="rv-track" aria-label="第 ${i+1} 題，共 ${items.length} 題">${items.map((_,j) => `<i class="${j<i ? "past" : j===i ? "now" : ""}"></i>`).join("")}</div>
      <div class="rv-task">
        <div class="rv-question">
          <h1>${q.prompt.replace(/(\d+) (?=[時分包盒隻天輛人大層張個倍小])/g, "$1&nbsp;")}</h1>
          ${q.note ? `<p>${q.note}</p>` : ""}
          ${q.dial ? '<div class="rv-face"></div>' : ""}
          ${q.set ? '<p>先選短針或長針，再點鐘面上的數字。</p>' : ""}
          <div class="rv-hint" role="status"></div>
        </div>
        <div class="rv-work">
          ${q.period ? `<div class="rv-options">${options(["上午","中午","下午"],"data-period")}</div>` : ""}
          ${q.set ? '<div class="rv-options"><button class="btn" data-slot="0">短針</button><button class="btn" data-slot="1">長針</button></div>' :
            `<div class="rv-form">${slots}${q.unit ? `<small>${q.unit}</small>` : ""}</div>`}
          ${q.compare ? `<div class="rv-options">${options(["＜","＝","＞"],"data-sign")}</div>` :
            q.set ? '<div class="rv-options"><button class="btn" data-move="-1">往回一格</button><button class="btn" data-move="1">往前一格</button></div>' : keypad}
          <div class="rv-actions"><button class="btn" data-hint>看提示</button><button class="btn primary" data-check>檢查答案</button></div>
        </div>
      </div>`);
    const one = sel => host.querySelector(sel);
    const hint = one(".rv-hint"), check = one("[data-check]");
    function update() {
      if (q.dial) one(".rv-face").innerHTML = clock(...(q.set ? values.map(Number) : q.answer),q.set);
      for (const btn of host.querySelectorAll("[data-slot]")) {
        const j = Number(btn.dataset.slot);
        if (!q.set) {
          btn.textContent = values[j] || "？";
          btn.setAttribute("aria-label", labels[j] + " " + (values[j] || "還沒填"));
        }
        const editing = active===j && !solved && !(checked?.fields.every(Boolean) && !checked.periodOK);
        btn.setAttribute("aria-pressed", String(editing));
        btn.classList.toggle("right", !!checked?.fields[j] && !editing);
      }
      for (const btn of host.querySelectorAll("[data-period],[data-sign]")) {
        btn.setAttribute("aria-pressed",String(btn.dataset.period ? part===btn.dataset.period : values[0]===btn.dataset.sign));
      }
      check.disabled = !solved && (values.includes("") || (!!q.period && !part));
    }
    function showHint(retry) {
      usedHint = true;
      const message = tries>=2 && q.help ? q.help : q.hint;
      hint.innerHTML = `<b>${retry ? "再試一次！" : "小提示"}</b> ${message}${hintGrid(q)}`;
    }
    function select(j) { active = j; replace = true; }
    function submit() {
      checked = checkAnswer(q,values,part);
      if (!checked.correct) {
        tries++;
        if (!progress.missed.includes(i)) {
          progress.missed.push(i);
          if (!mode) saveReview(id,progress);
        }
        if (!mode) updateMistake(mistakeId);
        const j = checked.fields.indexOf(false);
        if (j>=0) select(j);
        showHint(true);
        if (!checked.periodOK) {
          part = "";
          if (j<0) hint.textContent = "時刻填對了！再選一次上午、中午或下午。";
        }
        check.textContent = "再試一次";
        update();
        return;
      }
      solved = true;
      progress.done++;
      progress.sec += (Date.now()-started)/1000;
      if (mode) {
        const learned = !tries && !usedHint;
        updateMistake(mistakeId, learned);
        if (learned) mastered++;
      } else saveReview(id, progress);
      if (progress.done===items.length) {
        const wrong = progress.missed.map(n => {
          const missed = items[n], question = missed.q;
          const prefix = mode ? subjects[missed.subject].title+" " : "";
          return prefix + `第 ${missed.number} 題　` + (question.dial ? question.answer.join(" 時 ") + " 分" :
            question.prompt + " " + question.form.replaceAll("#","□"));
        });
        const label = mode ? "錯題加強・"+(subjects[mode]?.title || "兩科一起練") : "期末複習・"+shortTitle;
        logSession({ id, label, correct:items.length-wrong.length, total:items.length, wrong, sec:progress.sec });
      }
      hint.classList.add("rv-success");
      hint.textContent = tries ? "答對了！你找到方法了！" : "答對了！";
      one(".rv-track .now").className = "past";
      for (const btn of host.querySelectorAll("button")) btn.disabled = btn!==check;
      check.textContent = progress.done===items.length ? "完成這一回 ✓" : "下一題 →";
      update();
    }
    function enterDigit(digit) {
      const factor = values.length===3 && active<2;
      const next = replace || values[active].length>=2 ? digit : values[active]+digit;
      values[active] = next;
      replace = false;
      if (active<values.length-1 && (factor || next.length===2 || Number(next)>1)) {
        const j = values.findIndex((v,n) => n>active && (!v || (checked && !checked.fields[n])));
        if (j>=0) select(j);
      }
    }
    host.onclick = e => {
      const btn = e.target.closest("button");
      if (solved) {
        if (btn===check) progress.done===items.length ? finish() : question();
        return;
      }
      if (q.set && e.target.closest(".rv-clock")) {
        const box = one(".rv-clock").getBoundingClientRect();
        const dx = e.clientX-box.left-box.width/2, dy = e.clientY-box.top-box.height/2;
        if (Math.hypot(dx,dy)<box.width*.14) return;
        const n = (Math.round(Math.atan2(dx,-dy)*6/Math.PI)+12)%12;
        values[active] = String(active ? n*5 : n||12);
        if (!active) select(1);
      } else if (!btn || btn.disabled) return;
      else if (btn===check) return submit();
      else if (btn.hasAttribute("data-hint")) return showHint(false);
      else if (btn.dataset.slot !== undefined) select(+btn.dataset.slot);
      else if (btn.dataset.sign) values[0] = btn.dataset.sign;
      else if (btn.dataset.period) part = btn.dataset.period;
      else if (btn.dataset.move) {
        const n = (+values[active]+(active ? 5 : 1)*Number(btn.dataset.move)+(active ? 60 : 12))%(active ? 60 : 12);
        values[active] = String(active ? n : n||12);
      } else if (btn.dataset.key) {
        const k = btn.dataset.key;
        if (k==="清除" || k==="退格") {
          if (k==="退格" && !values[active] && active>0) select(active-1);
          values[active] = k==="清除" ? "" : values[active].slice(0,-1);
          replace = false;
        } else enterDigit(k);
      }
      if (checked) checked.fields = checked.fields.map((ok,j) => ok && values[j]===String(q.answer[j]));
      update();
    };
    update();
  }
  if (progress.done===items.length) finish();
  else question();
}
