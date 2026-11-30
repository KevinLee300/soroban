import test from "node:test";
import assert from "node:assert/strict";
import { GAMES, GROUPS, makeQuestion, findGame } from "../js/kids.js";

const N = 300;
const each = (id, fn) => { for (const level of [1, 2, 3]) for (let k = 0; k < N; k++) fn(makeQuestion(findGame(id), level), level); };
const picked = (q) => q.choices[q.answer].value;
const donutCount = (html) => (html.match(/class="donut/g) || []).length;

test("幼兒數學：18 個遊戲加綜合挑戰，每題都有題目、不重複的選項和正確答案", () => {
  assert.equal(GAMES.length, 19); // 18 個遊戲＋綜合挑戰
  assert.equal(GROUPS.length, 5);
  for (const g of GAMES) for (const level of [1, 2, 3]) for (let k = 0; k < N; k++) {
    const q = makeQuestion(g, level);
    assert.ok(q.say.length > 0, g.id);
    assert.ok(q.choices.length >= 2 && q.choices.length <= 5, `${g.id} 選項數`);
    assert.ok(q.answer >= 0 && q.answer < q.choices.length, `${g.id} 答案位置`);
    assert.equal(new Set(q.choices.map((c) => String(c.value))).size, q.choices.length, `${g.id} 選項重複：${q.choices.map((c) => c.value)}`);
  }
});

test("數甜甜圈：圖上的數量就是答案，最多 20 個", () => each("count", (q, level) => {
  assert.equal(picked(q), q.meta.n);
  assert.equal(donutCount(q.scene), level === 3 ? q.meta.total : q.meta.n);
  assert.ok(donutCount(q.scene) <= 20);
}));

test("哪一盤多：答案真的比較多（或比較少）", () => each("more", (q) => {
  const [a, b] = q.choices.map((c) => c.value), ans = picked(q);
  assert.equal(ans, q.meta.fewer ? Math.min(a, b) : Math.max(a, b));
  assert.equal(donutCount(q.choices[0].html), a);
}));

test("數字比大小", () => each("numcmp", (q) => {
  assert.equal(picked(q), q.meta.small ? Math.min(...q.meta.vals) : Math.max(...q.meta.vals));
}));

test("加法、減法、湊一湊、平分：算式正確，中班的數字範圍", () => {
  each("add", (q, level) => {
    const { a, b } = q.meta;
    assert.equal(picked(q), a + b);
    assert.ok(a + b <= (level === 1 ? 5 : level === 2 ? 10 : 18));
    assert.deepEqual(q.scene.split('<span class="kop">+</span>').map(donutCount), [a, b]);
  });
  each("sub", (q) => {
    const { a, b } = q.meta;
    assert.equal(picked(q), a - b);
    assert.ok(a - b >= 0 && a <= 18);
    assert.equal(donutCount(q.scene), a);
    assert.equal((q.scene.match(/class="donut eaten"/g) || []).length, b);
  });
  each("make", (q) => { assert.equal(picked(q) + q.meta.a, q.meta.total); });
  each("share", (q) => { assert.equal(picked(q) * q.meta.kids, q.meta.total); assert.ok(q.meta.total <= 20); assert.equal(donutCount(q.scene), q.meta.total); });
});

test("數字接龍、找規律、數錢幣、形狀的邊", () => {
  each("next", (q) => assert.equal(picked(q), q.meta.ans));
  each("pattern", (q, level) => { if (level === 3) assert.equal(picked(q), q.meta.ans); else assert.equal(picked(q), q.meta.unit[q.meta.cut]); });
  each("coins", (q) => { assert.equal(picked(q), q.meta.tens * 10 + q.meta.fives * 5 + q.meta.ones); assert.ok(picked(q) <= 60); });
  each("shape", (q, level) => { if (level === 3) assert.equal(picked(q), q.meta.ans); else assert.equal(picked(q), q.meta.name); });
});

test("比長短：答案是最長（或最短），而且長度差得夠明顯", () => each("length", (q, level) => {
  const lens = q.meta.lens;
  assert.equal(picked(q), q.meta.short ? Math.min(...lens) : Math.max(...lens));
  const sorted = [...lens].sort((a, b) => a - b);
  for (let i = 1; i < sorted.length; i++) assert.ok(sorted[i] - sorted[i - 1] >= (level === 1 ? 18 : 9));
}));

test("學習紀錄用的題目說明：每個遊戲都說得出是哪一題", async () => {
  const { describe } = await import("../js/kids.js");
  for (const g of GAMES) for (const level of [1, 2, 3]) for (let k = 0; k < 50; k++) {
    const text = describe(g, makeQuestion(g, level));
    assert.ok(text.length >= 3 && !text.includes("undefined") && !text.includes("NaN"), `${g.id}: ${text}`);
  }
  assert.match(describe(findGame("numcmp"), makeQuestion(findGame("numcmp"), 3)), /^比大小：\d+、\d+、\d+$/);
});

test("時鐘：答案就是鐘面上的時間，選項裡有容易看錯的時間", async () => {
  const { timeText } = await import("../js/kids.js");
  assert.equal(timeText(3, 0), "3 點");
  assert.equal(timeText(3, 30), "3 點半");
  assert.equal(timeText(12, 45), "12 點 45 分");
  for (const id of ["clock", "clockpick"]) each(id, (q, level) => {
    assert.equal(picked(q), q.meta.time);
    assert.ok(q.meta.h >= 1 && q.meta.h <= 12);
    assert.ok((level === 1 ? [0] : level === 2 ? [0, 30] : [15, 45]).includes(q.meta.m));
    // 鐘面的指針角度要對：長針 m*6 度，短針 (h + m/60)*30 度
    const html = id === "clock" ? q.scene : q.choices[q.answer].html;
    assert.ok(html.includes(`rotate(${q.meta.m * 6} 50 50)`));
    assert.ok(html.includes(`rotate(${((q.meta.h % 12) + q.meta.m / 60) * 30} 50 50)`));
  });
});

test("小故事：重新算一次故事裡的數字，答案要一樣，而且在 0–18", () => each("story", (q) => {
  const ans = picked(q), nums = q.say.match(/\d+/g).map(Number);
  assert.equal(ans, q.meta.ans);
  assert.ok(ans >= 0 && ans <= 18, q.say);
  let expect;
  if (q.say.includes("後來") && q.say.indexOf("媽媽再給") < q.say.indexOf("後來")) expect = nums[0] + nums[1] - nums[2];
  else if (q.say.includes("後來")) expect = nums[0] - nums[1] + nums[2];
  else if (q.say.includes("一共") || /比.+多 \d+/.test(q.say) || q.say.includes("媽媽再給")) expect = nums[0] + nums[1];
  else expect = nums[0] - nums[1];
  assert.equal(ans, expect, q.say);
}));

test("誰最高：從同一地面看花朵高度，選最高或最矮的圖片", () => each("order", (q) => {
  const shown = q.choices.map(c => +c.html.match(/data-height="(\d+)"/)[1]);
  assert.equal(shown[q.answer], q.meta.low ? Math.min(...shown) : Math.max(...shown));
  assert.equal(new Set(shown).size, shown.length);
  assert.equal(q.pic, true);
  assert.ok(q.choices.every(c => c.html.includes('viewBox="0 0 100 190"') && c.html.includes('M9 176h82')));
  assert.ok(!q.text && !q.say.includes("比"));
}));

test("哪個不一樣、數字小火車", () => {
  each("odd", (q) => {
    const htmls = q.choices.map((c) => c.html), odd = htmls[q.answer];
    assert.equal(htmls.filter((h) => h === odd).length, 1);
    assert.equal(new Set(htmls).size, 2);
  });
  each("machine", (q, level) => {
    const { cells, step } = q.meta;
    assert.equal(cells.length, 6);
    for (let i = 1; i < cells.length; i++) assert.equal(cells[i] - cells[i - 1], step);
    assert.equal(picked(q), cells.at(-1));
    assert.ok((level === 1 ? [1] : level === 2 ? [1, 2] : [2, 5]).includes(step));
    assert.equal((q.scene.match(/class="train-wagon(?: |")/g) || []).length, 6);
    assert.equal((q.scene.match(/ missing"/g) || []).length, 1);
    assert.ok(!q.scene.includes("機器"));
  });
});

test("綜合挑戰：10 題都來自不同的遊戲，題目標示是哪一種，答案正確", async () => {
  const { MIX, describe } = await import("../js/kids.js");
  for (const level of [1, 2, 3]) for (let k = 0; k < 40; k++) {
    const qs = Array.from({ length: 10 }, () => makeQuestion(MIX, level));
    const from = qs.map((q) => q.from);
    for (let i = 1; i < from.length; i++) assert.notEqual(from[i], from[i - 1], "連續兩題同一種");
    for (const q of qs) {
      const g = findGame(q.from);
      assert.ok(g && g.id !== "mix");
      assert.equal(q.tag, g.title);
      assert.ok(q.answer >= 0 && q.answer < q.choices.length);
      const text = describe(MIX, q);
      assert.ok(text.length > 2 && !/undefined|NaN/.test(text), text);
    }
  }
  // 一直出下去，18 個遊戲都會輪到
  const seen = new Set();
  for (let i = 0; i < 18 * 3; i++) seen.add(makeQuestion(MIX, 2).from);
  assert.equal(seen.size, 18);
});

test("看圖小故事：圖案數量與刪除線可直接算出答案", () => each("story", (q, level) => {
  const { a, b, op } = q.meta;
  assert.equal((q.scene.match(/class="story-token/g) || []).length, op === "+" ? a + b : a);
  assert.equal((q.scene.match(/story-token eaten/g) || []).length, op === "-" ? b : 0);
  assert.equal(picked(q), op === "+" ? a + b : a - b);
  assert.ok(picked(q) <= (level === 1 ? 5 : level === 2 ? 10 : 18));
}));

test("數錢幣：同一輪從十元，循序加入五元和一元", () => {
  for (const level of [1, 2, 3]) {
    const qs = Array.from({ length: 10 }, (_, i) => makeQuestion(findGame("coins"), level, Math.random, i));
    qs.forEach((q, i) => {
      const { tens, fives, ones } = q.meta;
      assert.equal(tens, level === 1 ? i % 5 + 1 : Math.floor(i / 2) + 1);
      assert.equal(fives, level === 1 ? 0 : level === 2 ? i % 2 + 1 : 1);
      assert.equal(ones, level === 3 ? i % 2 + 1 : 0);
      assert.equal((q.scene.match(/class="kcoin c10"/g) || []).length, tens);
      assert.equal((q.scene.match(/class="kcoin c5"/g) || []).length, fives);
      assert.equal((q.scene.match(/class="kcoin c1"/g) || []).length, ones);
      assert.equal(picked(q), tens * 10 + fives * 5 + ones);
    });
    if (level > 1) assert.ok(qs.every((q, i) => i === 0 || picked(q) > picked(qs[i - 1])));
  }
});
