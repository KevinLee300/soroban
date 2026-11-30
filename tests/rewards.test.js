import test from "node:test";
import assert from "node:assert/strict";
import { rewardActivity, addRewardSession, markRewardPaid } from "../js/rewards.js";
import { logSession, loadRewards, recordRewardPayment, clearLog, addProfile, selectProfile } from "../js/storage.js";
const day = "2026-11-30";
const entry = (id, overrides = {}) => ({ id, c: 9, n: 10, label: id, d: day, t: 12345, ...overrides });

test("獎勵資格：排除簡單、短題、低分、舊練習單與未知活動", () => {
  for (const id of ["m.coins.1", "sheet.1", "m.unknown.2", "sheet.unknown.3", "1", "2.add", "3.make5", "3.from5", "3.unknown", "times.practice", "clock.1", "duo.1"]) {
    assert.equal(rewardActivity(entry(id)), null, id);
  }
  for (const patch of [{n:9}, {c:8}, {c:11}, {c:9.5}, {n:10.5}]) assert.equal(rewardActivity(entry("m.coins.2", patch)), null);
  assert.equal(rewardActivity(entry("sheet.2", {n:13,c:13})), null);
  assert.equal(rewardActivity(entry("sheet.compare.3", {n:36,c:32})), null);
  assert.equal(rewardActivity(entry("sheet.compare.3", {n:36,c:33})), "sheet");
  assert.equal(rewardActivity(entry("sheet.2", {n:26,c:24})), "sheet");
  assert.equal(rewardActivity(entry("m.coins.2")), "math.coins");
  assert.equal(rewardActivity(entry("3.plus")), "abacus");
  assert.equal(rewardActivity(entry("4")), "abacus");
  assert.equal(rewardActivity(entry("times.story.2")), "times.story");
});

test("每天三種才有100；重試、換題型、換難度、補發後重玩都不增加", () => {
  let days = {};
  days = addRewardSession(days, entry("m.coins.2"));
  assert.equal(days[day].activities.length, 1);
  assert.equal(addRewardSession(days, entry("m.coins.3")), days);
  days = addRewardSession(days, entry("sheet.seq.2", {n:24,c:22}));
  assert.equal(addRewardSession(days, entry("sheet.adds.3", {n:24,c:24})), days);
  assert.equal(days[day].earnedAt, 0);
  assert.equal(markRewardPaid(days, day, 2), days);
  days = addRewardSession(days, entry("m.order.2"));
  assert.equal(days[day].earnedAt, 12345);
  const earned = days;
  assert.equal(addRewardSession(days, entry("m.story.3")), earned);
  days = markRewardPaid(days, day, 23456);
  assert.equal(days[day].paidAt, 23456);
  assert.equal(markRewardPaid(days, day, 34567), days);
  assert.equal(addRewardSession(days, entry("m.story.3")), days);
  const tomorrow = addRewardSession(days, entry("m.coins.2", {d:"2026-12-01"}));
  assert.equal(tomorrow["2026-12-01"].activities.length, 1);
  assert.equal(tomorrow[day].paidAt, 23456);
});

test("每位家人分開，重讀與清除學習紀錄不會重領；儲存失敗不顯示成功", () => {
  const data = new Map();
  const previous = globalThis.localStorage;
  globalThis.localStorage = { getItem:k=>data.get(k)??null, setItem:(k,v)=>data.set(k,v), removeItem:k=>data.delete(k) };
  try {
    for (const id of ["m.coins.2", "m.order.2", "m.story.3"]) logSession({id,label:id,correct:9,total:10});
    const d = Object.keys(loadRewards())[0];
    assert.ok(loadRewards()[d].earnedAt);
    assert.equal(recordRewardPayment(d), true);
    assert.equal(recordRewardPayment(d), false);
    clearLog();
    logSession({id:"m.coins.2",label:"數錢",correct:10,total:10});
    assert.ok(loadRewards()[d].paidAt);
    assert.equal(loadRewards()[d].activities.length, 3);
    assert.equal(addProfile("測試家人"), true);
    assert.deepEqual(loadRewards(), {});
    logSession({id:"m.coins.2",label:"數錢",correct:10,total:10});
    assert.equal(loadRewards()[d].activities.length, 1);
    assert.equal(recordRewardPayment(d), false);
    selectProfile("我");
    data.set("soroban.rewards.v1", JSON.stringify({[d]:{activities:[],earnedAt:123,paidAt:0}}));
    globalThis.localStorage.setItem = () => { throw new Error("quota"); };
    assert.equal(recordRewardPayment(d), false);
    assert.equal(loadRewards()[d].paidAt, 0);
    data.set("soroban.rewards.v1", '{"bad":null}');
    assert.deepEqual(loadRewards(), {});
  } finally {
    if (previous === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previous;
  }
});
