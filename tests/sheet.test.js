import test from "node:test";
import assert from "node:assert/strict";
import { SHEET_TYPES, SHEET_MODES, sheetProgressId, makeSheet, makeSheetSections, sheetBlanks } from "../js/sheet.js";

test("練習單：6 個區塊、13 個格子，每格都有答案", () => {
  for (const level of [1, 2, 3]) for (let k = 0; k < 300; k++) {
    const s = makeSheet(level), blanks = sheetBlanks(s);
    assert.equal(blanks.length, 13);
    for (const b of blanks) assert.ok(b.label.length > 2 && (typeof b.ans === "number" ? b.ans >= 0 : [">", "<", "="].includes(b.ans)), JSON.stringify(b));
  }
});

test("練習單：每個區塊的答案都算得對，數字範圍符合難度", () => {
  for (const level of [1, 2, 3]) for (let k = 0; k < 300; k++) {
    const s = makeSheet(level), max = level === 1 ? 10 : level === 2 ? 20 : 100;
    // 接著填：等差、空 2 格、前兩格有給
    const vs = s.seq.cells.map((c) => c.v);
    for (let i = 1; i < 6; i++) assert.equal(vs[i] - vs[i - 1], s.seq.step);
    assert.equal(s.seq.cells.filter((c) => c.blank).length, 2);
    assert.ok(!s.seq.cells[0].blank && !s.seq.cells[1].blank);
    assert.ok(vs[5] <= max, `接著填太大：${vs}`);
    // 比大小
    for (const r of s.compare) assert.equal(r.ans, r.a > r.b ? ">" : r.a < r.b ? "<" : "=");
    if (level > 1) assert.ok(s.compare.some((r) => r.ans === "="));
    // 分一分
    for (const b of s.bonds) { assert.equal(b.shown + b.ans, b.total); assert.ok(b.shown >= 1 && b.ans >= 1 && b.total <= 18); }
    // 加、減
    for (const a of s.adds) { assert.equal(a.ans, a.a + a.b); assert.ok(a.ans <= (level === 1 ? 5 : level === 2 ? 10 : 18)); }
    for (const x of s.subs) { assert.equal(x.ans, x.a - x.b); assert.ok(x.ans >= 1 && x.a <= 18); }
    // 找數字：把答案放回去，算式要成立
    for (const f of s.finds) { assert.ok(f.check(f.ans), JSON.stringify(f.text)); assert.ok(f.ans >= 1 && f.ans <= 9); }
  }
});

test("練習單：同一個區塊的兩題不會一模一樣", () => {
  for (const level of [1, 2, 3]) for (let k = 0; k < 300; k++) {
    const s = makeSheet(level);
    assert.notDeepEqual([s.adds[0].a, s.adds[0].b], [s.adds[1].a, s.adds[1].b]);
    assert.notDeepEqual([s.subs[0].a, s.subs[0].b], [s.subs[1].a, s.subs[1].b]);
    assert.notDeepEqual([s.bonds[0].total, s.bonds[0].shown], [s.bonds[1].total, s.bonds[1].shown]);
  }
});

test("練習單系列：六種單一題型各連續十二區，答案依畫面順序排列", () => {
  for (const level of [1, 2, 3]) for (const { id } of SHEET_TYPES) for (let k = 0; k < 100; k++) {
    const sections = makeSheetSections(level, id);
    assert.equal(sections.length, 12);
    assert.ok(sections.every((s) => s.kind === id));
    const expected = sections.flatMap(({ kind, data }) => {
      if (kind === "seq") return data.cells.filter((c) => c.blank).map((c) => c.v);
      return data.map((q) => q.ans);
    });
    const blanks = sheetBlanks(sections);
    assert.deepEqual(blanks.map((b) => b.ans), expected);
    assert.equal(blanks.length, id === "compare" ? 36 : 24);
    assert.ok(blanks.every((b) => b.label.length > 2));
  }
});

test("混合題每種兩區、26 格，舊 makeSheet 仍為13格", () => {
  let seed = 17;
  const rng = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
  const sections = makeSheetSections(2, "mix", rng);
  assert.deepEqual(sections.map((s) => s.kind), [...SHEET_TYPES, ...SHEET_TYPES].map((t) => t.id));
  seed = 17;
  assert.deepEqual(sheetBlanks(sections.slice(0, 6)), sheetBlanks(makeSheet(2, rng)));
  assert.equal(sheetBlanks(sections).length, 26);
  assert.throws(() => makeSheetSections(2, "unknown"), RangeError);
});

test("練習單：三種難度的加減法每一題都有甜甜圈圖", () => {
  for (const level of [1, 2, 3]) for (let k = 0; k < 200; k++) {
    const s = makeSheet(level);
    for (const q of [...s.adds, ...s.subs]) assert.equal(q.pic, true);
  }
});

test("七種入口與既有星星代號相容，加倍後須答對至少九成才三顆星", async () => {
  const { stars } = await import("../js/logic.js");
  assert.equal(SHEET_MODES.length, 7);
  assert.equal(sheetProgressId("mix", 2), "sheet.2");
  assert.equal(sheetProgressId("adds", 1), "sheet.adds.1");
  for (const mode of SHEET_MODES) {
    const total = sheetBlanks(makeSheetSections(1, mode.id)).length;
    const need = Math.ceil(total * .9);
    assert.equal(stars(need - 1, total), 2);
    assert.equal(stars(need, total), 3);
  }
});
