import test from "node:test";
import assert from "node:assert/strict";
import * as B from "../js/battle.js";

const seeded = (seed) => { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };
const monster = (id, x) => ({ id, x, y: 0.5, hp: 40, max: 40, speed: 0.06, wob: 0, slow: 0 });

test("流星等兩人集星；空場保留到下一關，優先擊中最近三隻", () => {
  const b = B.createBattle();
  B.correct(b, 0); B.correct(b, 0);
  assert.deepEqual(b.stars, [true, false]);
  B.correct(b, 1);
  assert.equal(b.casts, 0);
  B.nextStage(b);
  b.monsters = [0.1, 0.7, 0.2, 0.6].map((x, i) => monster(i, x));
  B.step(b, 0.01);
  assert.deepEqual(B.takeEvents(b).filter(e => e.weapon === "meteor").map(e => e.id), [3, 1, 2]);
  assert.deepEqual(b.stars, [false, false]);
  assert.equal(b.casts, 1);
});

test("極光冰封讓所有怪物停下，兩秒後恢復移動", () => {
  const b = B.createBattle({ skill: "frost" });
  b.monsters = [monster(1, 0.2), monster(2, 0.8)];
  B.correct(b, 1); B.correct(b, 0);
  for (let i = 0; i < 8; i++) B.step(b, 0.25);
  assert.deepEqual(b.monsters.slice(0, 2).map(m => m.x), [0.2, 0.8]);
  B.step(b, 0.05);
  assert.ok(b.monsters[0].x > 0.2 && b.monsters[1].x < 0.8);
});

test("星盾擋一次魔王撞擊；盾還在就先存星，下一拍再補盾", () => {
  const b = B.createBattle({ skill: "ward" });
  for (const p of [0, 1, 0, 1]) B.correct(b, p);
  assert.ok(b.shield);
  assert.equal(b.casts, 1);
  b.monsters = [{ ...monster(1, 0.5), boss: true }, monster(2, 0.5)];
  B.step(b, 0.01);
  assert.equal(b.castle, B.CASTLE_HP - 1);
  assert.equal(b.shield, false);
  B.step(b, 0.01);
  assert.equal(b.shield, true);
  assert.equal(b.casts, 2);
  assert.deepEqual(b.stars, [false, false]);
});

// 模擬一整場：兩個孩子各隔幾秒答對一題（0 = 不答），升級卡隨便選
function play(gapA, gapB, seed, stage = 0, dragon = null, aspect = 0.75) {
  const rng = seeded(seed), b = B.createBattle({ aspect, stage, rng });
  let ta = gapA, tb = gapB;
  for (let i = 0; i < 400000; i++) {
    b.speedK = B.fieldSpeed(b);
    if (dragon && !b.egg) B.setEgg(b, ...dragon);
    B.step(b, 0.05 * B.BATTLE_PACE); B.takeEvents(b);
    if (gapA && (ta -= 0.05) <= 0) { B.correct(b, 0); ta += gapA; }
    if (gapB && (tb -= 0.05) <= 0) { B.correct(b, 1); tb += gapB; }
    for (const t of b.turrets) while (t.offer) B.choose(b, t.p, t.offer[Math.floor(rng() * t.offer.length)].id);
    if (b.state === "clear") B.nextStage(b); else if (b.state !== "play") break;
  }
  return b;
}

test("平衡：不答題守不住；兩個人一起答題可以打完全 16 關", () => {
  for (const seed of [1, 2, 3, 4, 5]) {
    const idle = play(0, 0, seed);
    assert.equal(idle.state, "lose");
    assert.ok(idle.stage <= 1, "不答題最多撐到第 2 關");
    const team = play(9, 6, seed);
    assert.equal(team.state, "win", `seed ${seed}：中班 9 秒＋小二 6 秒一題應該要贏`);
    assert.equal(team.stage, 15);
  }
  // 只有一個人答題：有時候會輸（要合作）
  const solo = [1, 2, 3, 4, 5, 6].map((seed) => play(0, 5, seed).state);
  assert.ok(solo.includes("lose"), `只有一個人答題都贏了：${solo}`);
});

test("第 6–16 關有不同的怪物和指定魔王，且可以直接開始", () => {
  assert.equal(new Set(B.STAGES.map(({ monster }) => monster)).size, 16);
  for (let stage = 5; stage < B.STAGES.length; stage++) {
    const b = B.createBattle({ stage, aspect: 0.75, rng: seeded(stage) });
    const st = B.STAGES[stage];
    for (const t of b.turrets) t.weapons = {};
    for (let i = 0; i < 200 && b.spawned < 4; i++) B.step(b, 0.05);
    assert.deepEqual([...new Set(b.monsters.map(({ kind }) => kind))], [st.monster, ...st.guests]);
    b.spawned = st.count;
    b.spawnT = 0;
    B.step(b, 0.05);
    assert.equal(b.monsters.find(({ boss }) => boss)?.kind, st.bossKind ?? st.monster);
    assert.equal(play(9, 6, stage, stage).state, "win", `從第 ${stage + 1} 關也可以過關`);
  }
});

test("答對會追擊；每答對 2 題可以選一張升級卡", () => {
  const b = B.createBattle({ rng: seeded(7) });
  for (let i = 0; i < 80; i++) B.step(b, 0.05); // 讓怪物出來
  B.correct(b, 0);
  const e1 = B.takeEvents(b);
  assert.ok(e1.some((e) => e.type === "special" && e.p === 0));
  assert.ok(e1.some((e) => e.type === "hit" && e.weapon === "special" && e.by === 0));
  assert.equal(b.turrets[0].offer, null);
  B.correct(b, 0);
  const offer = b.turrets[0].offer;
  assert.equal(offer.length, 3);
  assert.equal(new Set(offer.map((c) => c.id)).size, 3);
  assert.ok(offer.some((c) => c.kind === "new" || c.kind === "up"), "一定有一張武器卡");
  assert.equal(b.turrets[1].offer, null, "另一個人的不受影響");
});

test("大絕招集滿三格才可放，空場保留、換關保留，兩人接力傷害算合作", () => {
  const b = B.createBattle({ skill: "ward" });
  B.correct(b, 0); B.correct(b, 0);
  assert.equal(B.ultimate(b, 0), false);
  for (const p of [0, 0, 1, 1, 1]) B.correct(b, p);
  assert.equal(B.ultimate(b, 0), false);
  B.nextStage(b);
  assert.deepEqual(b.turrets.map(t => t.energy), [3, 3]);
  b.shield = false;
  b.monsters = [monster(1, 0.2), monster(2, 0.8)];
  assert.ok(B.ultimate(b, 1));
  assert.equal(B.ultimate(b, 1), false);
  assert.equal(B.relaySeconds(b, 1), 0);
  assert.equal(B.relaySeconds(b, 0), 3);
  b.t += 2.9 * B.BATTLE_PACE;
  assert.ok(B.ultimate(b, 0));
  assert.deepEqual(b.scores.map(s => s.damage), [0, 22, 44]);
  assert.ok(b.shield);
  assert.equal(b.combos, 1);
  assert.deepEqual(b.turrets.map(t => t.energy), [0, 0]);
});

test("第一發清場仍可接力拿盾，超過三秒就各算個人攻擊", () => {
  for (const delay of [1, 3.1]) {
    const b = B.createBattle();
    for (const t of b.turrets) t.energy = 3;
    b.monsters = [{ ...monster(1, 0.2), hp: 1 }];
    B.ultimate(b, 0);
    b.t += delay * B.BATTLE_PACE;
    if (delay > 3) b.monsters.push(monster(2, 0.7));
    assert.ok(B.ultimate(b, 1));
    assert.equal(b.shield, delay < 3);
    assert.equal(b.scores[1].damage, delay < 3 ? 0 : 8);
  }
});

test("中場每關只抽一次，事件期間不出怪、不答題、不選卡，金幣不能重複拿", () => {
  const b = B.createBattle();
  assert.equal(B.startBonus(b), false);
  B.correct(b, 0); B.correct(b, 0);
  b.spawned = 12;
  assert.ok(B.startBonus(b, () => 0));
  assert.equal(b.bonus.id, "coins");
  B.step(b, 5); B.correct(b, 0);
  assert.equal(b.t, 0);
  assert.equal(b.turrets[0].correct, 2);
  assert.equal(B.choose(b, 0, b.turrets[0].offer[0].id), false);
  for (const p of [0, 1]) for (let i = 0; i < 3; i++) {
    assert.ok(B.collectBonus(b, p, i));
    assert.equal(B.collectBonus(b, p, i), false);
  }
  assert.ok(b.shield);
  assert.deepEqual(b.turrets.map(t => t.energy), [3, 1]);
  assert.equal(B.ultimate(b, 0), false);
  b.bonus = null;
  assert.equal(B.startBonus(b), false);
  B.nextStage(b); b.spawned = 15;
  assert.ok(B.startBonus(b, () => 0));
  assert.notEqual(b.bonus.id, "coins");
});

test("彩虹讓兩座砲塔冷卻加倍，愛心先補血再送盾", () => {
  const b = B.createBattle();
  b.spawned = 12;
  B.startBonus(b, () => 0.5);
  for (const p of [0, 1]) B.collectBonus(b, p, 0);
  b.bonus = null;
  assert.equal(b.haste, 8 * B.BATTLE_PACE);
  B.step(b, 0.1);
  for (const t of b.turrets) assert.ok(Math.abs(t.cd.arrow - 0.1) < 1e-6);
  B.nextStage(b); b.spawned = 15; b.castle--;
  B.startBonus(b, () => 0.99);
  B.collectBonus(b, 0, 0);
  assert.equal(b.castle, B.CASTLE_HP);
  assert.equal(b.shield, false);
  B.collectBonus(b, 1, 0);
  assert.ok(b.shield);
});

test("八種進化都能先拿搭檔或先滿級，會出現進化卡並保留兩種武器", () => {
  for (const w of B.WEAPON_IDS) for (const first of [true, false]) {
    const { partner } = B.EVOLUTIONS[w], b = B.createBattle(), t = b.turrets[0];
    t.weapons = first ? { [w]: 4, [partner]: 1 } : { [w]: 5 };
    assert.equal(B.evolution(t.weapons, w), null);
    t.offer = B.makeOffer(t, seeded(45)); t.picks = 1;
    const card = t.offer.find(c => c.evolves?.includes(w));
    assert.ok(B.choose(b, 0, card.id));
    B.nextStage(b);
    assert.equal(B.evolution(t.weapons, w), B.EVOLUTIONS[w]);
    assert.equal(t.weapons[partner], 1);
    assert.equal(B.evolution(b.turrets[1].weapons, w), null);
  }
});

test("進化確實改變八種攻擊的傷害、目標數或控場", () => {
  function fire(w, evolved) {
    const b = B.createBattle(), t = b.turrets[0], partner = B.EVOLUTIONS[w].partner;
    t.weapons = { [w]: 5 }; t.cd = { [w]: 0, [partner]: 9 };
    if (evolved) t.weapons[partner] = 1;
    b.monsters = Array.from({length: 8}, (_, i) => monster(i, 0.26 + i * 0.01));
    B.step(b, 0.01);
    return b;
  }
  for (const w of ["arrow", "laser", "bomb", "star"]) {
    assert.ok(fire(w, true).scores[0].damage > fire(w, false).scores[0].damage, w);
  }
  for (const [w, effect] of [["wave", "slow"], ["bolt", "frozen"], ["vine", "root"], ["ice", "slow"]]) {
    const count = evo => fire(w, evo).monsters.filter(m => m[effect] > 0).length;
    assert.ok(count(true) > count(false), w);
  }
});

test("升級卡：攻擊力、攻擊速度、學會新武器、武器升級都有效；武器最多 5 級", () => {
  const b = B.createBattle({ rng: seeded(3) }), t = b.turrets[1];
  const give = (card) => { t.picks = 1; t.offer = [card]; assert.ok(B.choose(b, 1, card.id)); };
  give({ id: "atk", kind: "atk" }); give({ id: "atk", kind: "atk" });
  assert.equal(t.atk, 2); assert.ok(B.dmgMult(t) > 1.7);
  give({ id: "spd", kind: "spd" });
  assert.equal(t.spd, 1); assert.ok(B.rateMult(t) > 1);
  give({ id: "new-laser", kind: "new", w: "laser" });
  assert.equal(t.weapons.laser, 1);
  for (let i = 0; i < 8; i++) give({ id: "up-laser", kind: "up", w: "laser" });
  assert.equal(t.weapons.laser, B.MAX_WLV);
  // 滿級的武器不會再出現在升級卡裡；已經會的武器不會再出現「學會」
  for (let k = 0; k < 100; k++) {
    for (const c of B.makeOffer(t, Math.random)) {
      assert.notEqual(c.id, "up-laser"); assert.notEqual(c.id, "new-laser"); assert.notEqual(c.id, "new-arrow");
    }
  }
  assert.equal(B.choose(b, 1, "沒有這張卡"), false);
});

test("八種武器都打得到怪物，冰凍會讓怪物變慢", () => {
  assert.deepEqual(B.WEAPON_IDS, ["arrow", "laser", "wave", "bolt", "ice", "bomb", "vine", "star"]);
  for (const w of B.WEAPON_IDS) {
    const b = B.createBattle({ rng: seeded(11) }), t = b.turrets[0];
    t.weapons = { [w]: 3 }; t.cd = { [w]: 5 };       // 先不射，等怪物走近
    b.turrets[1].weapons = {}; b.turrets[1].cd = {};
    for (let i = 0; i < 200; i++) B.step(b, 0.05);
    B.takeEvents(b);
    t.cd[w] = 0;
    B.step(b, 0.05);
    const ev = B.takeEvents(b);
    assert.ok(ev.some((e) => e.type === "hit" && e.by === 0 && e.weapon === w), `${w} 沒有打到怪物`);
    if (w === "ice") assert.ok(b.monsters.some((m) => m.slow > 0) || ev.some((e) => e.type === "kill"));
  }
});

test("砲塔先守自己那一半；進下一關城堡補血、砲塔保留", () => {
  const b = B.createBattle({ rng: seeded(5) });
  const left = { id: 901, x: 0.2, y: 0.5, hp: 50, max: 50, speed: 0, wob: 0, slow: 0, kind: "slime" };
  const right = { id: 902, x: 0.7, y: 0.5, hp: 50, max: 50, speed: 0, wob: 0, slow: 0, kind: "slime" };
  b.monsters = [left, right]; b.spawnT = 999;
  b.turrets[0].cd.arrow = 0; b.turrets[1].cd.arrow = 0;
  B.step(b, 0.01);
  const shots = B.takeEvents(b).filter((e) => e.type === "arrow");
  assert.ok(shots.find((e) => e.p === 0).x2 < 0.5, "左邊的砲塔先打左邊");
  assert.ok(shots.find((e) => e.p === 1).x2 >= 0.5, "右邊的砲塔先打右邊");
  b.castle = 5; b.turrets[0].weapons.wave = 2; b.state = "clear";
  B.nextStage(b);
  assert.equal(b.stage, 1); assert.equal(b.castle, 8); assert.equal(b.turrets[0].weapons.wave, 2); assert.equal(b.monsters.length, 0);
});


test("孵龍看兩人的本關答題數，不會搶走星星，也不能單人代答", () => {
  const b = B.createBattle({skill:"ward"});
  assert.equal(B.setEgg(b, "X", "I"), false);
  assert.equal(B.setEgg(b, "I", "F"), true);
  assert.equal(B.setEgg(b, "T", "T"), false);
  for (let n=0;n<5;n++) B.correct(b, 0);
  assert.equal(b.egg.level, 0);
  for (let n=0;n<4;n++) B.correct(b, 1);
  assert.equal(b.shield, true);
  assert.equal(b.egg.level, 3);
  assert.deepEqual(B.takeEvents(b).filter(e=>e.type==="hatch").map(e=>e.level), [1,2,3]);
  B.nextStage(b);
  assert.equal(b.egg, null);
  B.setEgg(b, "T", "T");
  assert.deepEqual(b.egg.answers,[0,0]);
  assert.equal(b.egg.level,0);
});

test("六種配對不分先後，龍息會等怪物進場、各有效果且有冷卻", () => {
  for (const key of ["FF","II","TT","FI","FT","IT"]) {
    const b = B.createBattle();
    b.spawnT = 999;
    for (const t of b.turrets) t.weapons = {};
    B.setEgg(b, key[1], key[0]);
    assert.equal(b.egg.key, key);
    B.correct(b, 0); B.correct(b, 1);
    b.stars.fill(false);
    b.castle = 7;
    B.step(b,0.1);
    assert.equal(B.takeEvents(b).some(e=>e.type==="breath"),false);
    b.monsters = [0.6,0.65,0.7,0.85,0.9,0.95].map((x,i)=>monster(i,x));
    B.step(b,0.01);
    const hits = B.takeEvents(b).filter(e=>e.weapon===key);
    assert.equal(hits.length, { FF:1, II:3, TT:5, FI:1, FT:3, IT:6 }[key]);
    if (key==="FF") assert.equal(b.monsters[0].hp,35);
    if (key==="II") assert.ok(b.monsters[0].frozen>1);
    if (key==="IT") assert.ok(b.monsters.every(m=>m.slow>1));
    B.step(b,0.1);
    assert.equal(B.takeEvents(b).some(e=>e.type==="breath"),false);
    b.egg.cd = 0;
    B.step(b,0.1);
    assert.equal(b.castle,key==="FI" ? 8 : 7);
  }
});

test("彩虹龍滿血保留治療，敗北不會復活", () => {
  const b = B.createBattle();
  B.setEgg(b,"F","I"); B.correct(b,0); B.correct(b,1);
  b.monsters = [monster(1,0.7)];
  B.step(b,0.05);
  assert.equal(b.egg.healed,false);
  b.castle=1;
  b.monsters = [monster(2,0.5)];
  B.step(b,0.05);
  assert.equal(b.state,"lose");
  B.correct(b,0);
  assert.equal(b.castle,0);
});

test("六種小龍都能陪兩人守完十六關，只靠一人答題孵不出龍", () => {
  for (const [i,key] of Object.keys(B.DRAGONS).entries()) {
    const team = play(9,6,i+1,0,key);
    assert.equal(team.state, "win", key);
    assert.equal(team.egg.key, key);
    const solo = play(0,5,i+1,0,key);
    assert.equal(solo.egg.level, 0);
    assert.equal(solo.state, play(0,5,i+1).state);
  }
});

function encounter(stage) {
  const b = B.createBattle({stage, rng:seeded(37)});
  for (const t of b.turrets) t.weapons = {};
  b.spawnT = 0;
  B.step(b, 0.01);
  const m = b.monsters[0];
  b.monsters = [m];
  b.spawnT = 999;
  m.x = 0.3; m.y = 0.5;
  B.takeEvents(b);
  return [b, m];
}

test("泡泡擋一次攻擊，各自答對才會點亮自己的砲塔", () => {
  const [b,m] = encounter(8);
  B.correct(b,0);
  assert.equal(m.hp,m.max);
  assert.ok(!m.bubble);
  assert.deepEqual(b.turrets.map(t=>t.charged),[true,false]);
  B.correct(b,0);
  assert.ok(m.hp < m.max);
  assert.deepEqual(B.takeEvents(b).filter(e=>["pop","power"].includes(e.type)).map(e=>e.type),["power","pop"]);
  B.nextStage(b);
  assert.deepEqual(b.turrets.map(t=>t.charged),[false,false]);
});

test("雷鳥先蓄力再衝刺，冰封會暫停蓄力，每隻只衝一次", () => {
  const [b,m] = encounter(9);
  B.step(b,0.05);
  const charge=m.charge;
  m.frozen=0.2; B.step(b,0.2);
  assert.equal(m.charge,charge);
  assert.equal(m.x,0.3);
  for(let i=0;i<30;i++) B.step(b,0.05);
  assert.ok(m.x>0.4);
  assert.equal(B.takeEvents(b).filter(e=>e.type==="dash").length,1);
});

test("火團分成兩顆小火星，火星不再分裂，全部清光才能過關", () => {
  const [b,m] = encounter(10);
  b.bossOut=true; m.boss=true; m.hp=1;
  B.correct(b,0); B.step(b,0.01);
  assert.equal(b.state,"play");
  assert.equal(b.monsters.length,2);
  assert.ok(b.monsters.every(m=>m.small));
  for(const child of b.monsters) child.hp=1;
  B.correct(b,0); B.correct(b,0); B.step(b,0.01);
  assert.equal(b.state,"clear");
});

test("月蝕魔王半血只開一次傳送門，四隻援軍也算在勝利條件內", () => {
  const [b,m] = encounter(11);
  b.bossOut=true; m.boss=true; m.hp=m.max/2+1;
  B.correct(b,0); B.correct(b,0);
  assert.equal(B.takeEvents(b).filter(e=>e.type==="portal").length,4);
  assert.equal(b.monsters.length,5);
  m.hp=0; B.step(b,0.01);
  assert.equal(b.state,"play");
  for(const ally of b.monsters) ally.hp=0;
  B.step(b,0.01);
  assert.equal(b.state,"clear");
});

test("雙星旋風要兩人合招，打退小怪和魔王，空場保留星星", () => {
  const b=B.createBattle({skill:"vortex"});
  B.correct(b,0); B.correct(b,1);
  assert.equal(b.casts,0);
  b.monsters=[monster(1,0.3),{...monster(2,0.7),boss:true}];
  B.step(b,0.01);
  assert.ok(b.monsters[0].x<0.19);
  assert.ok(b.monsters[1].x>0.74 && b.monsters[1].x<0.75);
  assert.ok(b.monsters.every(m=>m.hp===38));
  assert.equal(b.casts,1);
  assert.deepEqual(b.stars,[false,false]);
});

test("平板橫向直接從第九到十六關開局，掛機無法過關，雙人能通關", () => {
  for(let stage=8;stage<B.STAGES.length;stage++) {
    assert.equal(play(0,0,stage,stage,null,1.85).state,"lose");
    assert.equal(play(9,6,stage,stage,null,1.85).state,"win");
  }
});

test("本局戰績只計實際扣血，破泡泡不計，換關保留，重玩歸零", () => {
  const b = B.createBattle();
  b.monsters = [{ ...monster(1, 0.1), bubble: true, hp: 2 }];
  B.correct(b, 0);
  assert.equal(b.scores[0].damage, 0);
  B.correct(b, 0);
  B.nextStage(b);
  assert.deepEqual(b.scores[0], { damage: 2, kills: 1 });
  assert.deepEqual(B.createBattle().scores[0], { damage: 0, kills: 0 });
});

test("兩人先後打同一隻怪，合招收尾時單獨計分", () => {
  const b = B.createBattle();
  b.monsters = [{ ...monster(1, 0.1), hp: 10 }];
  B.correct(b, 0);
  B.correct(b, 1);
  assert.deepEqual(b.scores, [
    { damage: 4, kills: 0 }, { damage: 4, kills: 0 }, { damage: 2, kills: 1 }
  ]);
});

test("飛毛兔只加速一次，盾甲蟹擋兩下才開始扣血", () => {
  const b = B.createBattle();
  const hare = { ...monster(1, 0.2), kind: "hare", hp: 21 };
  b.monsters = [hare];
  B.correct(b, 0);
  B.correct(b, 0);
  assert.equal(hare.speed, 0.06 * 1.6);
  const crab = { ...monster(2, 0.2), kind: "crab", bubble: true, extraShell: true };
  b.monsters = [crab];
  B.correct(b, 0);
  B.correct(b, 0);
  assert.equal(crab.hp, 40);
  B.correct(b, 0);
  assert.equal(crab.hp, 36);
});

function bossEncounter(stage) {
  const b = B.createBattle({ stage, rng: seeded(13) });
  for (const t of b.turrets) t.weapons = {};
  b.spawned = B.STAGES[stage].count;
  b.spawnT = 0;
  B.step(b, 0.01);
  const boss = b.monsters[0];
  boss.hp = boss.max / 2 + 1;
  return [b, boss];
}

test("蠍王半血擋兩擊，鹿王只回血一次", () => {
  const [sand, scorpion] = bossEncounter(12);
  B.correct(sand, 0);
  const hp = scorpion.hp;
  B.correct(sand, 0);
  B.correct(sand, 0);
  assert.equal(scorpion.hp, hp);
  B.correct(sand, 0);
  assert.ok(scorpion.hp < hp);
  const [grove, stag] = bossEncounter(14);
  B.correct(grove, 0);
  assert.ok(stag.hp > stag.max / 2);
  stag.hp = stag.max / 2;
  B.correct(grove, 0);
  assert.ok(stag.hp < stag.max / 2);
});

test("章魚王召喚四隻水母，清完才能進下一關", () => {
  const [b, boss] = bossEncounter(13);
  B.correct(b, 0);
  assert.equal(b.monsters.filter(m => m.kind === "jelly" && m.bubble).length, 4);
  boss.hp = 0;
  B.step(b, 0.05);
  assert.equal(b.state, "play");
  b.monsters.length = 0;
  B.step(b, 0.05);
  assert.equal(b.state, "clear");
});

test("發條巨神在七成、三成血各蓄力衝刺一次，擊倒後才全破", () => {
  const [b, titan] = bossEncounter(15);
  for (const fraction of [0.7, 0.3]) {
    titan.hp = titan.max * fraction;
    B.correct(b, 0);
    assert.ok(titan.charge > 0);
    for (let i = 0; i < 35; i++) B.step(b, 0.05);
    assert.equal(B.takeEvents(b).filter(e => e.type === "dash").length, 1);
  }
  titan.hp = 1;
  B.correct(b, 0);
  B.step(b, 0.05);
  assert.equal(b.state, "win");
});

test("巨神短時間內連續跨過兩道血量門檻，仍會分開衝兩次", () => {
  const [b, titan] = bossEncounter(15);
  titan.speed = 0.01;
  B.correct(b, 0);
  titan.hp = titan.max * 0.3;
  B.correct(b, 0);
  for (let i = 0; i < 80; i++) B.step(b, 0.05);
  assert.equal(B.takeEvents(b).filter(e => e.type === "dash").length, 2);
});

test("爆裂彈只波及附近、藤蔓定身、追星箭找最高血量", () => {
  const b = B.createBattle();
  const [tower, other] = b.turrets;
  other.weapons = {};
  tower.weapons = { bomb: 1 };
  const near = monster(1, 0.36), beside = monster(2, 0.31), far = monster(3, 0.83);
  b.monsters = [near, beside, far];
  B.step(b, 0.01);
  assert.ok(near.hp < 40 && beside.hp < 40);
  assert.equal(far.hp, 40);
  tower.weapons = { vine: 1 };
  B.step(b, 0.01);
  const x = near.x;
  tower.weapons = { star: 1 };
  B.step(b, 0.1);
  assert.equal(near.x, x);
  assert.ok(far.hp < 40);
});
