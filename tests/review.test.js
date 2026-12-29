import test from "node:test";
import assert from "node:assert/strict";
import { rounds, checkAnswer } from "../js/review.js";
import { loadReview, saveReview, addProfile, selectProfile } from "../js/storage.js";
import { matchingCollections } from "../js/catalog.js";

test("紙本六回各十題，每個空格都要填，填錯後可用原題重試", () => {
  assert.equal(Object.values(rounds).flat().length,6);
  for (const set of Object.values(rounds).flat()) {
    assert.equal(set.length,10);
    for (const q of set) {
      assert.equal(q.form.split("#").length-1,q.answer.length);
      assert.ok(q.prompt && q.hint && q.help);
      const values = q.answer.map(String);
      assert.ok(checkAnswer(q,values,q.period).correct);
      for (let i=0; i<values.length; i++) {
        for (const wrong of ["","99","abc"]) {
          const copy = values.slice(); copy[i] = wrong;
          const result = checkAnswer(q,copy,q.period);
          assert.equal(result.correct,false);
          assert.equal(result.fields.filter(v => !v).length,1);
        }
      }
      assert.ok(checkAnswer(q,values,q.period).correct);
    }
  }
});

test("讀鐘、撥鐘與經過時間對應紙本，整點可以填 0 或 00 分", () => {
  const [read,,elapsed] = rounds.clock;
  assert.equal(read.filter(q=>q.set).length,2);
  assert.deepEqual(read.map(q=>q.answer), [[7,0],[3,30],[9,15],[5,45],[8,20],[11,55],[10,8],[4,37],[4,25],[10,50]]);
  assert.ok(checkAnswer(read[0],["7","00"]).correct);
  assert.ok(!checkAnswer(read[0],["7",""]).correct);
  assert.deepEqual(elapsed.map(q=>q.answer), [[5],[35],[1],[25],[20],[3,45],[5,15],[5,45],[8,5],[7,45]]);
});

test("從過去推現在、從未來倒推與跨中午，時段也要選對", () => {
  const shifts = rounds.clock[1];
  assert.deepEqual(shifts.map(q=>[q.period,...q.answer]), [
    ["下午",1],["下午",2],["中午",12],["下午",2],["上午",8,30],
    ["上午",11],["上午",10],["下午",2,15],["上午",11,40],["下午",1,30],
  ]);
  assert.ok(!checkAnswer(shifts[0],["1"],"上午").correct);
  assert.ok(!checkAnswer(shifts[2],["12"],"下午").correct);
});

test("乘法口算、改寫、比較與生活題的算式及答案符合紙本", () => {
  const [facts,blanks,stories] = rounds.times;
  assert.deepEqual(facts.map(q=>q.answer[0]),[14,45,24,24,27,42,56,54,64,81]);
  assert.deepEqual(blanks.map(q=>q.answer),[[4,3,12],[7,4,28],[5,6,30],[9,3,27],[6],[7],[9],[9],["＜"],["＝"]]);
  assert.deepEqual(stories.map(q=>q.answer),[[2,9,18],[3,5,15],[4,8,32],[5,7,35],[6,6,36],[7,5,35],[8,4,32],[9,7,63],[8,6,48],[7,7,49]]);
  assert.deepEqual(checkAnswer(stories[0],["2","9","19"]).fields,[true,true,false]);
  assert.ok(!checkAnswer(blanks[0],["3","4","12"]).correct);
});

test("時鐘、乘除都能在活動目錄找到期末考", () => {
  for (const topic of ["時間","乘除"]) {
    assert.ok(matchingCollections({topic,method:"做練習"}).flatMap(g=>g.entries).some(e=>e.route==="#review"));
  }
});

test("切換使用者或回次不會混用作答進度", t => {
  const data = new Map(), before = globalThis.localStorage;
  globalThis.localStorage = {getItem:k=>data.get(k), setItem:(k,v)=>data.set(k,v)};
  t.after(()=>{globalThis.localStorage=before;});
  const state = {done:5,missed:[2,4],sec:100};
  saveReview("review.clock.1",state);
  assert.equal(loadReview("review.times.1").done,0);
  addProfile("測試");
  assert.equal(loadReview("review.clock.1").done,0);
  selectProfile("我");
  assert.deepEqual(loadReview("review.clock.1"),state);
});
