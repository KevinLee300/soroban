import test from "node:test";
import assert from "node:assert/strict";
import { rounds, checkAnswer, mistakeBatch } from "../js/review.js";
import { loadReview, saveReview, addProfile, selectProfile, loadMistakes, updateMistake, logSession } from "../js/storage.js";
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

function tempStorage(t) {
  const data = new Map(), before = globalThis.localStorage;
  globalThis.localStorage = {getItem:k=>data.get(k), setItem:(k,v)=>data.set(k,v)};
  t.after(()=>{globalThis.localStorage=before;});
}

test("切換使用者或回次不會混用作答進度", t => {
  tempStorage(t);
  const state = {done:5,missed:[2,4],sec:100};
  saveReview("review.clock.1",state);
  assert.equal(loadReview("review.times.1").done,0);
  addProfile("測試");
  assert.equal(loadReview("review.clock.1").done,0);
  selectProfile("我");
  assert.deepEqual(loadReview("review.clock.1"),state);
});

test("舊版已完成與未完成的回次、歷史紀錄合併去重，排除其他課程和異常題號", t => {
  tempStorage(t);
  saveReview("review.clock.2",{done:2,missed:[0,2],sec:10});
  saveReview("review.times.3",{done:10,missed:[9],sec:42});
  const log = (id, wrong) => logSession({id,label:"測試",correct:7,total:10,wrong});
  log("review.clock.2",["第 11 題　問時間","第 19 題　問時間","第 21 題　別回的題目"]);
  log("review.times.2",["第 11 題　乘法","第 31 題　超過範圍","壞掉的文字"]);
  log("times.practice",["第 1 題　不要收進來"]);
  assert.deepEqual(loadMistakes().sort(),["clock.11","clock.13","clock.19","times.11","times.30"]);
  for (const id of loadMistakes()) updateMistake(id,true);
  assert.deepEqual(loadMistakes(),[]);
  assert.deepEqual(loadReview("review.clock.2").missed,[0,2]);
});

test("錯題同題只收一次，重做原回仍保留，學會後又答錯會再收錄，家人清單分開", t => {
  tempStorage(t);
  updateMistake("times.5"); updateMistake("clock.5"); updateMistake("times.5");
  updateMistake("times.31"); updateMistake("clock.0");
  saveReview("review.times.1",{done:0,missed:[],sec:0});
  assert.deepEqual(loadMistakes(),["clock.5","times.5"]);
  updateMistake("clock.5",true);
  assert.deepEqual(loadMistakes(),["times.5"]);
  addProfile("另一位");
  assert.deepEqual(loadMistakes(),[]);
  updateMistake("clock.1");
  selectProfile("我");
  updateMistake("clock.5");
  assert.deepEqual(loadMistakes(),["times.5","clock.5"]);
});

test("加強練習能按科選、一題也能練、混合時輪流出題，題號對應原本的互動題", () => {
  const ids = ["times.19","times.30","clock.10","clock.11","clock.21"];
  assert.deepEqual(mistakeBatch([],"all"),[]);
  assert.equal(mistakeBatch(["clock.1"],"clock").length,1);
  assert.deepEqual(mistakeBatch(ids,"times").map(e=>e.number),[19,30]);
  const batch = mistakeBatch(ids,"all");
  assert.deepEqual(batch.map(e=>e.number),[10,19,11,30,21]);
  assert.equal(batch[0].q.set,true);
  assert.equal(batch[1].q.compare,true);
  assert.equal(batch[2].q.period,"下午");
  assert.equal(batch[3].q,rounds.times[2][9]);
  assert.equal(batch[4].q,rounds.clock[2][0]);
  const many = Array.from({length:30},(_,i)=>"times."+(i+1));
  assert.equal(mistakeBatch(many,"times").length,10);
  assert.equal(mistakeBatch(["clock.3",...many],"all").length,10);
});
