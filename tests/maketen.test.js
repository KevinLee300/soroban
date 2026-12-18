import test from "node:test";
import assert from "node:assert/strict";
import { tenFrame, rounds } from "../js/maketen.js";
import { matchingCollections } from "../js/catalog.js";

test("蘋果搬到左邊，一次一顆，總數不變，滿十就停", () => {
  assert.deepEqual(rounds.slice(0,3), [[9,6],[8,6],[7,6]]);
  rounds.forEach(([a,b], i) => {
    const need = 10 - a;
    for (let moved = 0; moved <= need; moved++) {
      const s = tenFrame(i, moved);
      assert.deepEqual([s.left,s.right,s.missing,s.friend], [a+moved,b-moved,need-moved,need]);
      assert.equal(s.left + s.right, a + b);
      assert.equal(s.total, a + b);
    }
    assert.deepEqual(tenFrame(i, need+1), tenFrame(i, need));
    assert.deepEqual(tenFrame(i, -1), tenFrame(i, 0));
  });
  assert.deepEqual([0,1,2].map(i=>tenFrame(i,i+1).right), [5,4,3]);
});

test("跟著學和動手玩都能找到湊十進位課", () => {
  for (const method of ["跟著學","動手玩"]) {
    assert.ok(matchingCollections({ method, topic:"加減" }).flatMap(g=>g.entries).some(e=>e.route==="#play-ten"));
  }
});
