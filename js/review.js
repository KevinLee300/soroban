// 依照小二上期末複習卷的題號排列。每個 # 是一個待填的數字。
export const subjects = {
  clock: { title: "時鐘", rounds: ["看鐘面、畫指針", "幾小時前、幾小時後", "過了多久？"] },
  times: { title: "九九乘法", rounds: ["乘法口算", "找出空格裡的數", "生活應用題"] },
};

const faces = [[7,0],[3,30],[9,15],[5,45],[8,20],[11,55],[10,8],[4,37],[4,25],[10,50]];
const readClock = faces.map(([h,m], i) => {
  const set = i >= 8;
  return {
    prompt: set ? `把時鐘撥到 ${h} 時 ${m} 分。` : "現在是幾時幾分？",
    dial: true, set, answer: [h,m], form: "# 時 # 分",
    hint: set ? "短針先選幾時，長針每走 1 大格就是 5 分鐘。" :
      "短針看幾時，長針從 12 開始數。1 大格是 5 分，1 小格是 1 分。",
    help: set ? `短針從 ${h} 出發，長針要走 ${m/5} 大格。` :
      `短針${m ? "已走過" : "指著"} ${h}。長針從 12 走了 ${Math.floor(m/5)} 大格${m%5 ? "，再走 " + m%5 + " 小格" : ""}。${m ? "" : "整點要填 0 分。"}`,
  };
});

// 已知的時刻（24 小時制）、要走的時數、保留的分鐘。
const shifts = [
  ["2 小時前是上午 11 時，現在是幾時？",11,2],
  ["現在是下午 5 時，3 小時前是幾時？",17,-3],
  ["現在是上午 9 時，3 小時後是幾時？",9,3],
  ["再過 2 小時就是下午 4 時，現在是幾時？",16,-2],
  ["1 小時前是上午 7 時 30 分，現在是幾時幾分？",7,1,30],
  ["現在是下午 2 時，3 小時前是幾時？",14,-3],
  ["再過 3 小時就是下午 1 時，現在是幾時？",13,-3],
  ["上午 10 時 15 分出發，4 小時後到達。到達時是幾時幾分？",10,4,15],
  ["現在是下午 1 時 40 分，2 小時前是幾時幾分？",13,-2,40],
  ["3 小時前是上午 10 時 30 分，現在是幾時幾分？",10,3,30],
];
const period = h => h < 12 ? "上午" : h === 12 ? "中午" : "下午";
const shiftClock = shifts.map(([prompt, h, change, m]) => {
  const end = h + change, hours = Math.abs(change);
  const path = Array.from({ length: hours + 1 }, (_, i) => {
    const step = h + i * Math.sign(change);
    return period(step) + (step % 12 || 12) + "時";
  });
  return {
    prompt, period: period(end), answer: m ? [end%12 || 12, m] : [end%12 || 12], form: m ? "# 時 # 分" : "# 時",
    hint: `從${path[0]}開始，${change > 0 ? "往後加" : "往前退"} ${hours} 小時。${m ? "分鐘不變。" : "正午是中午 12 時。"}`,
    help: path.join(" → ") + (m ? `，每次都保留 ${m} 分。` : "。"),
  };
});

const elapsed = [
  ["長針走 1 小格是 1 分鐘。走了 1 大格，是幾分鐘？", [5], "分鐘", "數一數，從 12 到 1 有幾小格？", "1 大格裡有 5 小格。"],
  ["長針從 12 出發，順時針第一次走到 7，經過了幾分鐘？", [35], "分鐘", "每一大格是 5 分鐘，往前數 7 大格。", "5、10、15、20、25、30，再加 5。"],
  ["長針走一整圈，短針剛好走了幾大格？", [1], "大格", "長針走一圈是 60 分鐘，等於幾小時？", "過了 1 小時，短針會走到下一個數字。"],
  ["小芸從 8 時 10 分讀書到 8 時 35 分，一共讀了幾分鐘？", [25], "分鐘", "從 10 分開始，數到 35 分。", "35 分減掉 10 分。"],
  ["下課時間從 9 時 50 分到 10 時 10 分，一共有幾分鐘？", [20], "分鐘", "先數到 10 時整，再數到 10 時 10 分。", "前面 10 分鐘，後面 10 分鐘，合起來呢？"],
  ["現在是 3 時 25 分，再過 20 分鐘是幾時幾分？", [3,45], "", "過了 20 分鐘，長針往前走 4 大格。", "小時不變，25 分再加 20 分。"],
  ["公車在 4 時 45 分開出，半小時後到站。到站時是幾時幾分？", [5,15], "", "半小時是 30 分鐘，先走到 5 時整。", "先走 15 分到 5 時，再走 15 分。"],
  ["現在是 6 時 10 分，25 分鐘前是幾時幾分？", [5,45], "", "回到過去，先往回數到 6 時整。", "先退 10 分到 6 時，再退 15 分。"],
  ["15 分鐘前是 7 時 50 分，現在是幾時幾分？", [8,5], "", "知道的是過去的時間，走 15 分鐘就到現在。", "先加 10 分到 8 時，再加 5 分。"],
  ["再過 20 分鐘就到 8 時 5 分的上課時間。現在是幾時幾分？", [7,45], "", "上課時間在未來。從上課時間往回數。", "先退 5 分到 8 時，再退 15 分。"],
].map(([prompt,answer,unit,hint,help]) => ({ prompt, answer, form: unit ? "# " + unit : "# 時 # 分", hint, help }));

const facts = [[2,7],[5,9],[4,6],[8,3],[3,9],[6,7],[7,8],[9,6],[8,8],[9,9]];
const repeats = [[4,3],[7,4],[5,6],[9,3]];
const missing = [[6,5,0],[8,7,1],[9,4,0],[7,9,1]];
const comparisons = [[6,8,7,7],[9,5,5,9]];
const stories = [
  ["每包有 2 塊餅乾，買 9 包，一共有幾塊餅乾？",2,9,"塊"],
  ["一輛三輪車有 3 個輪子。5 輛三輪車共有幾個輪子？",3,5,"個"],
  ["每張桌子坐 4 人，8 張桌子都坐滿了，一共有幾人？",4,8,"人"],
  ["小晴每天存 5 元，連續存了 7 天，她一共存了幾元？",5,7,"元"],
  ["每盒彩色筆有 6 枝，老師買了 6 盒，一共有幾枝彩色筆？",6,6,"枝"],
  ["有 5 隻瓢蟲，每隻背上有 7 個黑點。共有幾個黑點？",7,5,"個"],
  ["一隻章魚有 8 隻腳。4 隻章魚一共有幾隻腳？",8,4,"隻"],
  ["書架有 7 層，每層放 9 本書，一共放了幾本書？",9,7,"本"],
  ["一條緞帶長 8 公分，6 條接起來，不重疊也沒空隙，共長幾公分？",8,6,"公分"],
  ["小安有 7 張貼紙，小美的貼紙數是小安的 7 倍。小美有幾張？",7,7,"張"],
];

function groups(a,b) {
  return { groups: [a,b], hint: `每排 ${a} 個，數一數有幾排。`, help: Array.from({length:b}, (_,i) => a*(i+1)).join("、") };
}
const oral = facts.map(([a,b]) => ({
  ...groups(a,b), prompt: "算一算，答案是多少？", form: `${a} × ${b} ＝ #`, answer:[a*b],
}));
const blanks = [
  ...repeats.map(([a,b]) => ({
    ...groups(a,b), prompt: Array(b).fill(a).join(" ＋ "), note:"把加法改成乘法，先填每組有幾個。", form:"# × # ＝ #", answer:[a,b,a*b],
  })),
  ...missing.map(([a,b,i]) => ({
    ...groups(i ? a : b,i ? b : a), prompt: "空格裡要填幾？", form: `${i ? a : "#"} × ${i ? "#" : b} ＝ ${a*b}`, answer:[[a,b][i]],
    hint: `每次數 ${i ? a : b}，數幾次會到 ${a*b}？`,
  })),
  ...comparisons.map(([a,b,c,d]) => ({
    prompt:"比一比，選出正確的符號。", form:`${a} × ${b}  #  ${c} × ${d}`, compare:true,
    answer:[a*b < c*d ? "＜" : a*b > c*d ? "＞" : "＝"],
    hint:"先算左右兩邊。開口朝比較大的數，一樣大就選等號。", help:`左邊是 ${a*b}，右邊是 ${c*d}。`,
  })),
];
const wordProblems = stories.map(([prompt,a,b,unit]) => ({
  ...groups(a,b), prompt, note:"每組有幾個 × 有幾組 ＝ 一共有多少", form:"# × # ＝ #", answer:[a,b,a*b], unit,
}));

export const rounds = { clock:[readClock,shiftClock,elapsed], times:[oral,blanks,wordProblems] };

// 紙本題號在各科從 1 起算。混合練習兩科輪流，讓一次最多十題的練習也能練到兩科。
export function mistakeBatch(ids, mode) {
  const grouped = { clock:[], times:[] };
  for (const id of ids) {
    const [subject, raw] = id.split(".");
    const number = Number(raw), round = Math.ceil(number/10);
    grouped[subject].push({ subject, number, round, q: rounds[subject][round-1][(number-1)%10] });
  }
  if (mode !== "all") return grouped[mode].slice(0,10);
  const batch = [];
  for (let i=0; i<10 && batch.length<10; i++) {
    if (grouped.clock[i]) batch.push(grouped.clock[i]);
    if (grouped.times[i]) batch.push(grouped.times[i]);
  }
  return batch.slice(0,10);
}

export function checkAnswer(q, values, part) {
  const fields = q.answer.map((n,i) => q.compare ? values[i] === n :
    /^\d{1,2}$/.test(values[i]) && Number(values[i]) === n);
  const periodOK = !q.period || part === q.period;
  return { fields, periodOK, correct: periodOK && fields.every(Boolean) };
}
