// Automated Headless Simulation & Integrity Test Suite for DEADHOLD (Node.js)
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert");

const root = path.resolve(__dirname, "..");

// Create clean sandboxed browser-like global window for the zero-build scripts
const fakeStorage = {};
const sandbox = {
  console: console,
  Math: Math,
  Date: Date,
  performance: { now: () => Date.now() },
  localStorage: {
    getItem: (k) => (k in fakeStorage ? fakeStorage[k] : null),
    setItem: (k, v) => { fakeStorage[k] = String(v); },
    removeItem: (k) => { delete fakeStorage[k]; },
  },
  setTimeout: setTimeout,
  clearTimeout: clearTimeout,
};
sandbox.window = sandbox;
vm.createContext(sandbox);

// Same files and same order as the browser: taken from index.html, without the parts that need a real page
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const coreScripts = [...html.matchAll(/<script defer src="([^"]+)"/g)]
  .map((m) => m[1])
  .filter((rel) => !rel.startsWith("src/ui/") && rel !== "src/main.js");

for (const rel of coreScripts) {
  const code = fs.readFileSync(path.join(root, rel), "utf8");
  vm.runInContext(code, sandbox, { filename: rel });
}

const DH = sandbox.Deadhold;
const Sim = DH.ENGINE.Sim;
const State = DH.ENGINE.State;

let passed = 0;
function test(name, fn) {
  try {
    fn();
    console.log("  [PASS]", name);
    passed++;
  } catch (err) {
    console.error("  [FAIL]", name, "->", err.message);
    process.exitCode = 1;
  }
}

// Skips the construction time of a tower
function finishBuild(tower) { tower.buildTimer = 0; }

// Every search brings this find until the returned function is called
function onlyFind(id) {
  const all = DH.DATA.LOOT_FINDS;
  DH.DATA.LOOT_FINDS = [Object.assign({}, all.find((f) => f.id === id), { chance: 1 })];
  return () => { DH.DATA.LOOT_FINDS = all; };
}

// The unsearched spot under the mouse
function lootAt(st, x, y) {
  const hit = DH.ENGINE.Picking.pick(st, x, y);
  return hit && hit.kind === "loot" ? hit.target : null;
}

// Runs the battle until all towers are built and the fighters stand at their posts
function finishAllBuilds(st) {
  while (st.towers.some((t) => t.buildTimer > 0)) Sim.update(st, 0.05);
}

console.log("\n=== DEADHOLD Automated Engine Test Suite ===\n");

test("1. Data integrity: 5 base towers, 25 total tower stages, 10 Tier-4 specializations", () => {
  assert.strictEqual(DH.DATA.BASE_TOWER_ORDER.length, 5);
  const all = Object.values(DH.DATA.TOWERS);
  assert.strictEqual(all.length, 25);
  const t4 = all.filter((t) => t.tier === 4);
  assert.strictEqual(t4.length, 10);
  for (const t of all) {
    for (const nextId of t.upgradesTo || []) {
      assert.ok(DH.DATA.TOWERS[nextId], "Missing upgrade target: " + nextId);
    }
  }
});

test("2. Data integrity: 12 campaign maps, 27 enemy types, all wave references valid", () => {
  assert.strictEqual(DH.DATA.LEVEL_ORDER.length, 12);
  assert.strictEqual(Object.keys(DH.DATA.ENEMIES).length, 27);
  for (const lid of DH.DATA.LEVEL_ORDER) {
    const lvl = DH.DATA.LEVELS[lid];
    assert.ok(lvl.buildPads.length >= 7, lid + " pads");
    assert.ok(lvl.scavengeSpots.length === 6, lid + " scavenge spots");
    for (const w of lvl.waves) {
      for (const g of w.groups) {
        assert.ok(DH.DATA.ENEMIES[g.type], "Unknown enemy " + g.type + " in " + lid);
        assert.ok(lvl.rawPaths[g.path], "Unknown path " + g.path + " in " + lid);
        assert.ok(g.hole === undefined || lvl.special.holes[g.hole], "Unknown hole in " + lid);
      }
    }
  }
});

test("3. All 4 Heroes spawn cleanly (incl. Daryl's companion Dog) and cast Ultimates", () => {
  const save = State.defaultSave();
  for (const hid of DH.DATA.HERO_ORDER) {
    const st = State.createGameState("level_1", hid, "normal", save);
    assert.strictEqual(st.hero.heroId, hid);
    assert.ok(st.hero.hp >= 260);
    if (hid === "daryl") {
      const dog = st.soldiers.find((s) => s.isCompanionDog);
      assert.ok(dog, "Daryl must spawn companion Dog");
    }
    Sim.startNextWave(st, false);
    for (let i = 0; i < 60; i++) Sim.update(st, 0.05);
    assert.strictEqual(Sim.castHeroUltimate(st), true, hid + " ultimate failed");
    assert.ok(st.hero.ultimateCooldown > 0);
  }
});

test("4. Scavenging before Wave 1 triggers Wave 1 only when the hero reaches the wreck, then completes with Scrap + Bonus + Hero XP", () => {
  const save = State.defaultSave();
  const st = State.createGameState("level_1", "rick", "normal", save);
  st._saveRef = save;
  const startScrap = st.scrap;
  const spot = st.scavengeSpots[0]; // Police car
  const restoreFinds = onlyFind("cooldown");
  assert.strictEqual(st.waveIndex, 0);
  assert.strictEqual(Sim.commandHeroScavenge(st, spot.id), true);
  assert.strictEqual(st.waveIndex, 0, "The click alone must not trigger the alarm");
  let guard = 0;
  while (st.hero.hasMoveOrder && guard++ < 600) {
    assert.strictEqual(st.waveIndex, 0, "No alarm while the hero is still walking");
    Sim.update(st, 0.05);
  }
  Sim.update(st, 0.05);
  const target = st.scavengeSpots[0];
  assert.ok(Math.hypot(st.hero.x - target.x, st.hero.y - target.y) < 30, "Hero must stand at the wreck");
  assert.strictEqual(st.waveIndex, 1, "Reaching the wreck must trigger Wave 1");
  for (let i = 0; i < 120; i++) Sim.update(st, 0.05);
  restoreFinds();
  assert.strictEqual(spot.looted, true, "Police car should be looted");
  assert.ok(st.scrap > startScrap + 45, "Scrap reward missing");
  assert.ok(st.hero.xp > 0 || st.hero.level > 1, "Hero XP not awarded");
});

test("5. Noise Meter triggers Bonus Horde at 100% and resets cleanly", () => {
  const save = State.defaultSave();
  const st = State.createGameState("level_1", "rick", "normal", save);
  Sim.startNextWave(st, false);
  Sim.addNoise(st, 100, 500, 350);
  assert.strictEqual(st.hordesTriggered, 1);
  assert.ok(st.noise < 50, "Noise should reset after horde");
  assert.ok(st.frenzyTimer > 0, "Frenzy should activate");
  const bonusQueued = st.spawnQueue.filter((q) => q.isHordeBonus);
  assert.ok(bonusQueued.length >= 4, "Bonus horde enemies should be queued");
});

test("6. Decoy Mast (T4B) absorbs 52% of nearby artillery noise", () => {
  const save = State.defaultSave();
  const st = State.createGameState("level_3", "rick", "normal", save);
  st.scrap = 3000;
  // Two neighbouring pads, closer than the 230px of the Decoy Mast
  const art = Sim.buildTower(st, "p_pad_1", "artillery_1");
  const baseNoise = Sim.getEffectiveTowerStats(st, art).noise;
  const tr = Sim.buildTower(st, "p_pad_2", "traps_1");
  finishBuild(tr); Sim.upgradeTower(st, tr.id, "traps_2");
  finishBuild(tr); Sim.upgradeTower(st, tr.id, "traps_3");
  finishBuild(tr); Sim.upgradeTower(st, tr.id, "decoy_mast");
  const mutedStats = Sim.getEffectiveTowerStats(st, art);
  assert.strictEqual(mutedStats.mutedByDecoy, true);
  assert.ok(Math.abs(mutedStats.noise - baseNoise * 0.48) < 1e-9, "Displayed noise must be reduced by 52%");
  st.noise = 0;
  Sim.addNoise(st, mutedStats.rawNoise, art.x, art.y);
  assert.ok(Math.abs(st.noise - baseNoise * 0.48) < 1e-9, "The absorption must be applied exactly once");
});

test("7. Tesla Coil (T4A) fires Chain Lightning across multiple walkers", () => {
  const save = State.defaultSave();
  const st = State.createGameState("level_3", "rick", "normal", save);
  st.scrap = 3000;
  const tr = Sim.buildTower(st, "p_pad_1", "traps_1");
  finishBuild(tr); Sim.upgradeTower(st, tr.id, "traps_2");
  finishBuild(tr); Sim.upgradeTower(st, tr.id, "traps_3");
  finishBuild(tr); Sim.upgradeTower(st, tr.id, "tesla_coil");
  Sim.startNextWave(st, false);
  let sawArc = false;
  for (let i = 0; i < 300; i++) {
    Sim.update(st, 0.05);
    if (st.lightningArcs.length > 0) sawArc = true;
  }
  assert.strictEqual(sawArc, true, "Tesla coil should generate lightning arcs");
  assert.ok(tr.kills > 0 || st.stats.kills > 0, "Tesla should damage/kill walkers");
});

test("8. Barricade Infection ('We Are All Infected') turns fallen soldier unless protected", () => {
  const save = State.defaultSave();
  const st = State.createGameState("level_1", "daryl", "normal", save); // Daryl has no Rick aura
  st.scrap = 500;
  const bar = Sim.buildTower(st, "pad_1", "barricade_1");
  finishAllBuilds(st);
  Sim.startNextWave(st, false);
  // Move a strong boss directly onto the first barricade soldier to force a fast kill
  const sol = st.soldiers.find((s) => s.towerId === bar.id);
  sol.hp = 1;
  // Spawn a heavy enemy next to soldier and let melee run
  st.enemies.push({
    id: "en_test", typeId: "swat", def: DH.DATA.ENEMIES.swat,
    pathIndex: 0, pathDist: 100, laneOffset: 0, x: sol.x + 8, y: sol.y, facing: -1,
    hp: 250, maxHp: 250, armor: 0.65, alive: true, isHordeBonus: false,
    engagedBy: sol.id, attackCooldown: 0.01, rangedCooldown: 0, summonTimer: 0,
    burnTimer: 0, burnDps: 0, bleedTimer: 0, bleedDps: 0, slowTimer: 0, slowFactor: 1,
    stunTimer: 0, vulnTimer: 0, hitFlash: 0, animPhase: 0,
  });
  sol.engagedEnemyId = "en_test";
  Sim.update(st, 0.05);
  assert.strictEqual(st.corpses.length, 1, "Fallen unprotected barricade soldier should spawn turning corpse");
  for (let i = 0; i < 65; i++) Sim.update(st, 0.05); // > 3.0s
  const turned = st.enemies.find((e) => e.typeId === "turned");
  assert.ok(turned, "Corpse should reanimate into a 'turned' walker after 3s");
});

test("9. Full Wave Combat Playthrough on Map 2 (Farm) & Map 3 (Prison) with zero NaN or crashes", () => {
  const save = State.defaultSave();
  for (const lid of ["level_2", "level_3"]) {
    const st = State.createGameState(lid, "negan", "normal", save);
    st.scrap = 2500;
    // Build a balanced defense of all 5 tower types
    Sim.buildTower(st, st.pads[0].id, "watchtower_1");
    Sim.buildTower(st, st.pads[1].id, "barricade_1");
    Sim.buildTower(st, st.pads[2].id, "chem_1");
    Sim.buildTower(st, st.pads[3].id, "artillery_1");
    Sim.buildTower(st, st.pads[4].id, "traps_1");
    Sim.startNextWave(st, false);
    Sim.startNextWave(st, false);
    Sim.startNextWave(st, false);
    for (let i = 0; i < 520; i++) {
      Sim.update(st, 0.05);
    }
    assert.ok(!Number.isNaN(st.scrap) && !Number.isNaN(st.noise) && !Number.isNaN(st.hero.x));
    assert.ok(st.stats.kills > 0, lid + " should record enemy kills");
  }
});

test("10. All 88 illustrated WQHD map, Tier-1/2/3/4 tower & soldier, trap zone, hero stance, barrier, cover, damage/death & UI assets exist on disk", () => {
  const manifest = DH.ENGINE.Assets.MANIFEST;
  const keys = Object.keys(manifest);
  assert.ok(keys.length >= 88, "Expected >= 88 assets in manifest, got " + keys.length);
  for (const k of keys) {
    const fp = path.join(root, manifest[k]);
    assert.ok(fs.existsSync(fp), "Missing asset file: " + manifest[k]);
  }
});

test("11. All 4 difficulty tiers (easy, normal, veteran, apocalypse) scale lives, scrap, HP & noise", () => {
  const save = State.defaultSave();
  const stEasy = State.createGameState("level_1", "rick", "easy", save);
  const stNorm = State.createGameState("level_1", "rick", "normal", save);
  const stVet = State.createGameState("level_1", "rick", "veteran", save);
  const stApoc = State.createGameState("level_1", "rick", "apocalypse", save);
  assert.strictEqual(stEasy.lives, 24);
  assert.strictEqual(stNorm.lives, 18);
  assert.strictEqual(stVet.lives, 12);
  assert.strictEqual(stApoc.lives, 8);
  assert.ok(stEasy.scrap > stNorm.scrap && stNorm.scrap > stApoc.scrap);
  Sim.startNextWave(stEasy, false);
  Sim.startNextWave(stApoc, false);
  Sim.update(stEasy, 0.1);
  Sim.update(stApoc, 0.1);
  assert.ok(stApoc.enemies[0].maxHp > stEasy.enemies[0].maxHp * 1.6);
});

test("12. Tower construction animation completes in ~1.4s and turret rotates smoothly toward zombies", () => {
  const save = State.defaultSave();
  const st = State.createGameState("level_1", "rick", "normal", save);
  const wt = Sim.buildTower(st, "pad_1", "watchtower_1");
  assert.ok(wt.buildTimer > 0.7, "Freshly built tower must start construction timer");
  Sim.startNextWave(st, false);
  for (let i = 0; i < 32; i++) Sim.update(st, 0.05); // 1.6s -> construction completes!
  assert.strictEqual(wt.buildTimer, 0, "Tower should finish building after ~1.4s");
  for (let j = 0; j < 80; j++) Sim.update(st, 0.05);
  assert.ok(wt.visualAngle !== 0, "Tower turret should rotate toward approaching zombies");
});

test("13. Progressive zombie damage stages (75%/50%/25%) spawn flying limb gibs & 0% spawns death animation", () => {
  const save = State.defaultSave();
  const st = State.createGameState("level_1", "rick", "normal", save);
  st.scrap = 800;
  Sim.buildTower(st, "pad_1", "watchtower_1");
  Sim.startNextWave(st, false);
  let sawStage1 = false, sawStage2 = false, sawStage3 = false, sawGib = false, sawDying = false;
  for (let i = 0; i < 260; i++) {
    Sim.update(st, 0.05);
    for (const e of st.enemies) {
      if (e.damageStage >= 1) sawStage1 = true;
      if (e.damageStage >= 2) sawStage2 = true;
      if (e.damageStage >= 3) sawStage3 = true;
    }
    if (st.gibs.length > 0) sawGib = true;
    if (st.dyingEnemies.length > 0) sawDying = true;
  }
  assert.ok(sawStage1 && sawStage2 && sawStage3, "Enemies must visually progress through 75%, 50%, 25% damage stages");
  assert.strictEqual(sawGib, true, "Limb/helmet gibs should fly off when damage thresholds are crossed");
  assert.strictEqual(sawDying, true, "Killed zombies should play dying collapse animation");
});

test("14. Calmer noise economy: grace cooldown is 38s and horde resets noise to 12%", () => {
  const save = State.defaultSave();
  const st = State.createGameState("level_1", "rick", "normal", save);
  Sim.startNextWave(st, false);
  Sim.addNoise(st, 100, 400, 300);
  assert.strictEqual(st.hordesTriggered, 1);
  assert.strictEqual(st.noise, 12);
  assert.strictEqual(st.noiseGraceTimer, 38);
});

test("15. Hero melee engagement is completely rock-steady (zero left-right oscillation or facing flip jitter)", () => {
  const save = State.defaultSave();
  const st = State.createGameState("level_1", "rick", "normal", save);
  // Move Rick to an explicit spot first, let him arrive, then spawn a tanky zombie within melee range
  Sim.commandHeroMove(st, 480, 340);
  for (let i = 0; i < 60; i++) Sim.update(st, 0.05);
  assert.strictEqual(st.hero.hasMoveOrder, false, "hasMoveOrder should clear on arrival");

  st.enemies.push({
    id: "en_melee_test", typeId: "swat", def: DH.DATA.ENEMIES.swat,
    pathIndex: 0, pathDist: 200, laneOffset: 0, x: 525, y: 340, facing: -1,
    hp: 600, maxHp: 600, armor: 0.4, alive: true, isHordeBonus: false,
    engagedBy: null, attackCooldown: 0.4, rangedCooldown: 0, summonTimer: 0,
    burnTimer: 0, burnDps: 0, bleedTimer: 0, bleedDps: 0, slowTimer: 0, slowFactor: 1,
    stunTimer: 0, vulnTimer: 0, hitFlash: 0, damageStage: 0, animPhase: 0,
    attackAnimTimer: 0, hitAnimTimer: 0, hitDir: 1, isMoving: false,
  });

  // Let Rick engage and settle in melee for 0.6s, then record x & facing for 3.0s (60 frames!)
  for (let i = 0; i < 12; i++) Sim.update(st, 0.05);
  assert.strictEqual(st.hero.engagedEnemyId, "en_melee_test", "Rick should engage nearby zombie");

  let facingFlips = 0;
  let lastFacing = st.hero.facing;
  let minX = st.hero.x, maxX = st.hero.x;
  for (let f = 0; f < 60; f++) {
    Sim.update(st, 0.05);
    if (st.hero.facing !== lastFacing) { facingFlips++; lastFacing = st.hero.facing; }
    if (st.hero.x < minX) minX = st.hero.x;
    if (st.hero.x > maxX) maxX = st.hero.x;
  }
  assert.strictEqual(facingFlips, 0, "Hero facing should never flip-flop during melee (flipped " + facingFlips + "x)");
  assert.ok(maxX - minX < 3, "Hero x position must stay rock-steady in melee (drift=" + (maxX - minX).toFixed(2) + "px)");
});

test("16. Single-Attribute Hero Skill Upgrades & Live Mid-Battle Sync: earned from Lv 2+, 4 focused skills per hero", () => {
  const save = State.defaultSave();
  for (const hid of DH.DATA.HERO_ORDER) {
    assert.strictEqual(DH.DATA.HEROES[hid].skills.length, 4, hid + " should have 4 unique skills");
    for (const sk of DH.DATA.HEROES[hid].skills) {
      assert.ok(sk.statBadge && sk.statBadge.length > 3, hid + "." + sk.id + " must have bold single-stat statBadge");
    }
    assert.strictEqual(State.getHeroAvailableSkillPoints(save, hid), 0, hid + " starts with 0 skill points at Lv 1 (earned on level up!)");
  }
  save.heroProgress.negan = { level: 5, xp: 0 };
  assert.strictEqual(State.getHeroAvailableSkillPoints(save, "negan"), 4);
  save.heroSkills.negan = { neg_tank: 2, neg_armor: 1 };
  assert.strictEqual(State.getHeroAvailableSkillPoints(save, "negan"), 1);

  const stBase = State.createGameState("level_1", "negan", "normal", State.defaultSave());
  const stUp = State.createGameState("level_1", "negan", "normal", save);
  assert.ok(stUp.hero.maxHp >= stBase.hero.maxHp + 80, "neg_tank rank 2 must boost Negan HP by +80");
  assert.ok(stUp.hero.armor >= stBase.hero.armor + 0.039, "neg_armor rank 1 must boost Negan armor by +4%");

  // Live Mid-Battle Upgrade Sync test!
  const beforeHp = stUp.hero.maxHp;
  save.heroSkills.negan.neg_tank = 3;
  State.syncHeroLiveStats(stUp, save);
  assert.strictEqual(stUp.hero.maxHp, beforeHp + 40, "Mid-battle syncHeroLiveStats must immediately add +40 Max HP");
});

test("17. Scouts arrive in four ways, never the same twice in a row, always after the same time", () => {
  const wait = (st, steps) => { for (let i = 0; i < steps; i++) Sim.update(st, 0.05); };
  const seen = new Set();
  let last = null;
  for (let n = 0; n < 40; n++) {
    const st = newBattle("level_1");
    st.lastEntrance = last;
    assert.strictEqual(Sim.castGlobalScouts(st, 520, 350), true);
    const kind = st.reinforceDrops[0].kind;
    assert.notStrictEqual(kind, last);
    seen.add(last = kind);
    wait(st, 17);
    assert.strictEqual(st.soldiers.length, 0, kind + " is too early");
    wait(st, 4);
    assert.strictEqual(st.soldiers.filter((s) => s.isScout).length, 2, kind + " must drop two scouts");
    wait(st, 24);
    assert.strictEqual(st.reinforceDrops.length, 0, kind + " must leave the map");
  }
  assert.strictEqual(seen.size, 4);
});

test("18. Visually distinct Tier-1/2/3/4 sprites map uniquely for ALL 5 towers, Barricade soldiers & Trap ground zones", () => {
  const A = DH.ENGINE.Assets;
  const bases = ["watchtower", "barricade", "chem", "artillery", "traps"];
  for (const b of bases) {
    const k1 = A.towerSpriteKey(b + "_1");
    const k2 = A.towerSpriteKey(b + "_2");
    const k3 = A.towerSpriteKey(b + "_3");
    assert.strictEqual(k1, "tower_" + b);
    assert.strictEqual(k2, "tower_" + b + "_2");
    assert.strictEqual(k3, "tower_" + b + "_3");
    assert.notStrictEqual(k1, k2);
    assert.notStrictEqual(k2, k3);
  }
  assert.strictEqual(A.towerSpriteKey("sniper_nest"), "tower_sniper");
  // All 4 Barricade soldier armor tiers + veteran scout must map to distinct illustrated sprites!
  assert.strictEqual(A.soldierSpriteKey({ style: "barricade_1" }), "ally_militia");
  assert.strictEqual(A.soldierSpriteKey({ style: "barricade_2" }), "ally_militia_2");
  assert.strictEqual(A.soldierSpriteKey({ style: "barricade_3" }), "ally_militia_3");
  assert.strictEqual(A.soldierSpriteKey({ style: "riot_wall" }), "ally_riot");
  assert.strictEqual(A.soldierSpriteKey({ style: "scav_squad" }), "ally_scav");
  assert.strictEqual(A.soldierSpriteKey({ style: "scout_vet" }), "ally_scout_vet");
  // All 3 Trap tiers drop distinct ground zone styles!
  assert.strictEqual(DH.DATA.TOWERS.traps_1.leavesZone, "wire");
  assert.strictEqual(DH.DATA.TOWERS.traps_2.leavesZone, "wire_2");
  assert.strictEqual(DH.DATA.TOWERS.traps_3.leavesZone, "wire_3");
});

test("19. Ranged Heroes (Rick & Daryl) automatically switch to Melee Weapon Stance in close combat and back to Ranged", () => {
  const save = State.defaultSave();
  for (const hid of ["rick", "daryl"]) {
    const st = State.createGameState("level_1", hid, "normal", save);
    assert.strictEqual(st.hero.combatStance, "ranged", hid + " should start in ranged stance");
    assert.ok(st.hero.cfg.meleeSprite && st.hero.cfg.meleeWeaponName, hid + " must define melee weapon & sprite");

    st.enemies.push({
      id: "en_stance_" + hid, typeId: "walker", def: DH.DATA.ENEMIES.walker,
      pathIndex: 0, pathDist: 100, laneOffset: 0, x: st.hero.x + 28, y: st.hero.y, facing: -1,
      hp: 80, maxHp: 80, armor: 0, alive: true, isHordeBonus: false,
      engagedBy: null, attackCooldown: 0.8, rangedCooldown: 0, summonTimer: 0,
      burnTimer: 0, burnDps: 0, bleedTimer: 0, bleedDps: 0, slowTimer: 0, slowFactor: 1,
      stunTimer: 0, vulnTimer: 0, hitFlash: 0, damageStage: 0, animPhase: 0,
      attackAnimTimer: 0, hitAnimTimer: 0, hitDir: 1, isMoving: false,
      knockVx: 0, knockVy: 0, knockZ: 0, knockVz: 0, airSpin: 0,
    });
    Sim.update(st, 0.05);
    assert.strictEqual(st.hero.combatStance, "melee", hid + " must switch to melee weapon stance when engaged");

    // Kill zombie and let meleeStanceHold expire -> switches cleanly back to ranged!
    st.enemies[0].hp = 0; st.enemies[0].alive = false;
    for (let i = 0; i < 30; i++) Sim.update(st, 0.05);
    assert.strictEqual(st.hero.combatStance, "ranged", hid + " must switch back to ranged stance after melee");
  }
});

test("20. Zombie death collapse rotates FORWARD matching lying-forward dead sprites (fallDir === facing)", () => {
  const save = State.defaultSave();
  const st = State.createGameState("level_1", "rick", "normal", save);
  st.scrap = 500;
  Sim.buildTower(st, "pad_1", "watchtower_1");
  Sim.startNextWave(st, false);
  for (let i = 0; i < 400 && st.dyingEnemies.length === 0; i++) Sim.update(st, 0.05);
  assert.ok(st.dyingEnemies.length > 0, "Should have at least one dying zombie");
  const d = st.dyingEnemies[0];
  assert.strictEqual(d.fallDir, d.facing >= 0 ? 1 : -1, "fallDir must match facing direction (forward fall)");
});

test("21. Concussive AoE Explosion (Napalm) triggers shockwaves, launches surviving zombies airborne & sends killed zombies flying", () => {
  const save = State.defaultSave();
  const st = State.createGameState("town", "rick", "normal", save);
  // Spawn 1 weak walker (will be blast-killed & launched as flying ragdoll) + 1 tough swat (will survive & fly airborne!)
  st.enemies.push(
    {
      id: "en_aoe_w", typeId: "walker", def: DH.DATA.ENEMIES.walker,
      pathIndex: 0, pathDist: 100, laneOffset: 0, x: 525, y: 300, facing: 1,
      hp: 40, maxHp: 80, armor: 0, alive: true, isHordeBonus: false,
      engagedBy: null, attackCooldown: 1, rangedCooldown: 0, summonTimer: 0,
      burnTimer: 0, burnDps: 0, bleedTimer: 0, bleedDps: 0, slowTimer: 0, slowFactor: 1,
      stunTimer: 0, vulnTimer: 0, hitFlash: 0, damageStage: 0, animPhase: 0,
      attackAnimTimer: 0, hitAnimTimer: 0, hitDir: 1, isMoving: false,
      knockVx: 0, knockVy: 0, knockZ: 0, knockVz: 0, airSpin: 0,
    },
    {
      id: "en_aoe_s", typeId: "swat", def: DH.DATA.ENEMIES.swat,
      pathIndex: 0, pathDist: 100, laneOffset: 0, x: 540, y: 310, facing: 1,
      hp: 800, maxHp: 800, armor: 0.4, alive: true, isHordeBonus: false,
      engagedBy: null, attackCooldown: 1, rangedCooldown: 0, summonTimer: 0,
      burnTimer: 0, burnDps: 0, bleedTimer: 0, bleedDps: 0, slowTimer: 0, slowFactor: 1,
      stunTimer: 0, vulnTimer: 0, hitFlash: 0, damageStage: 0, animPhase: 0,
      attackAnimTimer: 0, hitAnimTimer: 0, hitDir: 1, isMoving: false,
      knockVx: 0, knockVy: 0, knockZ: 0, knockVz: 0, airSpin: 0,
    }
  );
  assert.strictEqual(Sim.castGlobalNapalm(st, 500, 300), true);
  st.enemies.forEach((e) => { e.stunTimer = 5; }); // they wait where they are until the bombs fall
  assert.strictEqual(st.dyingEnemies.length, 0, "the jet needs a moment");
  const swat = st.enemies.find((e) => e.id === "en_aoe_s");
  let highest = 0;
  let rings = 0;
  for (let i = 0; i < 17; i++) { Sim.update(st, 0.05); highest = Math.max(highest, swat.knockZ); rings = Math.max(rings, st.shockwaves.length); }
  assert.strictEqual(st.fireballs.length, 5, "every bomb of the row must explode in a ball of fire");
  assert.strictEqual(rings, 1, "Napalm must emit an expanding shockwave ring");
  const ragdoll = st.dyingEnemies.find((d) => d.isBlastKill);
  assert.ok(ragdoll && Math.abs(ragdoll.vx) > 80, "Killed zombie must launch flying through the air!");
  assert.ok(swat.alive && highest > 8, "Surviving zombie must be launched airborne by shockwave!");
  // Simulate flight + bounce (~1.3s covers max random arc height cleanly)
  for (let i = 0; i < 26; i++) Sim.update(st, 0.05);
  assert.strictEqual(ragdoll.bounced, true, "Flying ragdoll should bounce on impact");
});

test("22. Hidden Side-Path Camouflage & 16s Barrier Breach unlocks the flank path progressively on Wave 3 on every map with a second road", () => {
  const save = State.defaultSave();
  for (const lid of DH.DATA.LEVEL_ORDER) {
    if (lid === "atlanta") continue; // the first map has a single road
    const st = State.createGameState(lid, "rick", "normal", save);
    st.lives = 1000;
    assert.ok(st.laneBarriers.length >= 1, lid + " must have a hidden side-path barrier");
    const bar = st.laneBarriers[0];
    assert.strictEqual(bar.status, "sealed", lid + " barrier must start sealed");
    assert.ok(bar.breachDuration >= 15.5, lid + " breach duration must be >= 16s");
    assert.ok(bar.cover.props.length >= 3, lid + " must hide the path behind a few objects");
    assert.strictEqual(new Set(bar.cover.props.map((p) => p.def.image)).size, bar.cover.props.length, lid + " must not repeat an object");
    assert.ok(bar.cover.end > 100, lid + " hidden path must be measured");

    Sim.startNextWave(st, false); // Wave 1
    assert.strictEqual(bar.status, "sealed");
    Sim.startNextWave(st, false); // Wave 2
    assert.strictEqual(bar.status, "sealed");
    Sim.startNextWave(st, false); // Wave 3 -> triggers 16s animated breach!
    assert.strictEqual(bar.status, "breaching", lid + " barrier must begin breaching on Wave 3");
    assert.ok(bar.breachers.length >= (bar.breacherType === "governor_tank" ? 1 : 3), lid + " breach must spawn animated breacher zombies");

    // Simulate 9s -> STILL breaching, the first objects are down
    let partly = false;
    for (let i = 0; i < 180; i++) {
      Sim.update(st, 0.05);
      const down = bar.cover.props.filter((p) => p.fall > 0).length;
      partly = partly || (down > 0 && down < bar.cover.props.length);
    }
    assert.strictEqual(bar.status, "breaching", lid + " barrier must still hold at 9s to give player reaction time");
    if (bar.breacherType !== "governor_tank") assert.ok(partly, lid + " objects must fall one after the other");

    // Simulate another 8s (total 17s > 16s) -> barrier collapses & reveals flank path!
    for (let j = 0; j < 160; j++) Sim.update(st, 0.05);
    assert.strictEqual(bar.status, "breached", lid + " barrier must collapse after 16s breachDuration");
    assert.ok(bar.revealTimer > 0, lid + " should show arrows after the breach");
    for (let k = 0; k < 120; k++) Sim.update(st, 0.05);
    assert.ok(bar.cover.props.every((p) => p.fall >= 1), lid + " all objects must be gone after the breach");
    assert.strictEqual(bar.breachers.length, 0);
  }
});

test("23. Campaign unlock: every map needs the one before it, maps beaten in an older save stay open", () => {
  const save = State.defaultSave();
  const order = DH.DATA.LEVEL_ORDER;
  assert.deepStrictEqual([order[0], order[3], order[5], order[10], order[11]], ["atlanta", "level_1", "level_2", "level_3", "railyard"]);
  assert.strictEqual(State.isLevelUnlocked(save, order[0]), true);
  for (let i = 1; i < order.length; i++) {
    assert.strictEqual(State.isLevelUnlocked(save, order[i]), false, order[i]);
    save.levelStars[order[i - 1]] = 1;
    assert.strictEqual(State.isLevelUnlocked(save, order[i]), true, order[i]);
  }
  const old = State.normalizeSave({ levelStars: { level_1: 3, level_2: 1 } });
  assert.strictEqual(State.isLevelUnlocked(old, "level_1"), true);
  assert.strictEqual(State.isLevelUnlocked(old, "level_2"), true);
  assert.strictEqual(State.isLevelUnlocked(old, "cells"), true);
  assert.strictEqual(State.isLevelUnlocked(old, "field"), false);
});

test("24. Tight Anti-AFK Balance: Doing nothing (0 towers) loses heavy fence lives in Waves 1-2, whereas building towers defends", () => {
  const save = State.defaultSave();
  // Case A: AFK (0 towers built, just Rick standing there) across Wave 1 & Wave 2!
  const stAfk = State.createGameState("level_1", "rick", "normal", save);
  const startLives = stAfk.lives;
  Sim.startNextWave(stAfk, false);
  for (let i = 0; i < 650; i++) Sim.update(stAfk, 0.05); // 32.5s Wave 1
  if (stAfk.waveIndex === 1 && stAfk.screen === "playing") Sim.startNextWave(stAfk, false);
  for (let j = 0; j < 700 && stAfk.screen === "playing"; j++) Sim.update(stAfk, 0.05);
  assert.ok(stAfk.lives <= startLives - 8 || stAfk.outcome === "defeat",
    "AFK player with 0 towers must leak heavily or lose (remaining lives: " + stAfk.lives + "/" + startLives + ")");

  // Case B: Active player spends starting scrap on 2-3 towers on Wave 1 -> holds cleanly!
  const stActive = State.createGameState("level_1", "rick", "normal", save);
  Sim.buildTower(stActive, "pad_4", "watchtower_1");
  Sim.buildTower(stActive, "pad_5", "barricade_1");
  Sim.startNextWave(stActive, false);
  for (let k = 0; k < 650; k++) {
    Sim.update(stActive, 0.05);
    if (stActive.scrap >= 75 && stActive.towers.length < 3) Sim.buildTower(stActive, "pad_1", "watchtower_1");
  }
  assert.ok(stActive.lives >= startLives - 3, "Active starter defense should hold Wave 1 cleanly (lives: " + stActive.lives + ")");
});

test("25. Hero K.O. & Comeback: Hero falls K.O. on-spot with timer, then revives right on the spot with full HP & shockwave", () => {
  const save = State.defaultSave();
  const st = State.createGameState("level_1", "rick", "normal", save);
  st.hero.x = 420; st.hero.y = 330; st.hero.homeX = 420; st.hero.homeY = 330; st.hero.hp = 1;
  // Spawn a heavy enemy next to Rick to knock him out
  st.enemies.push({
    id: "en_ko_test", typeId: "swat", def: DH.DATA.ENEMIES.swat,
    pathIndex: 0, pathDist: 100, laneOffset: 0, x: 432, y: 330, facing: -1,
    hp: 400, maxHp: 400, armor: 0.65, alive: true, isHordeBonus: false,
    engagedBy: st.hero.id, attackCooldown: 0.01, rangedCooldown: 0, summonTimer: 0,
    burnTimer: 0, burnDps: 0, bleedTimer: 0, bleedDps: 0, slowTimer: 0, slowFactor: 1,
    stunTimer: 0, vulnTimer: 0, hitFlash: 0, damageStage: 0, animPhase: 0,
    attackAnimTimer: 0, hitAnimTimer: 0, hitDir: 1, isMoving: false,
    knockVx: 0, knockVy: 0, knockZ: 0, knockVz: 0, airSpin: 0,
  });
  st.hero.engagedEnemyId = "en_ko_test";
  Sim.update(st, 0.05);
  assert.strictEqual(st.hero.alive, false, "Hero should be knocked out at 0 HP");
  assert.ok(st.hero.respawnTimer >= 15, "Hero must enter K.O. recovery timer");
  const koX = st.hero.x, koY = st.hero.y;

  // Simulate full K.O. duration (~16.5s) -> hero revives ON THE SPOT with full HP!
  for (let i = 0; i < 340; i++) Sim.update(st, 0.05);
  assert.strictEqual(st.hero.alive, true, "Hero must automatically recover after K.O. timer");
  assert.strictEqual(st.hero.hp, st.hero.maxHp, "Revived hero must have full HP");
  assert.ok(Math.abs(st.hero.x - koX) < 2 && Math.abs(st.hero.y - koY) < 2, "Hero must stand back up right where they fell K.O.");
});

test("26. Streamlined Global Workshop Pillars: 6 single-attribute 3-rank pillars cost stars [1,2,3], tower damage, scouts & Napalm CD", () => {
  assert.strictEqual(DH.DATA.UPGRADE_PILLARS.length, 6);
  const save = State.defaultSave();
  save.starsEarned = 12;
  save.boughtUpgrades = { up_wt: 2, up_scouts: 2, up_napalm: 2 };
  // Costs: each pillar [1,2,3] -> rank 2 = 3 stars each -> 9 spent, 3 left
  assert.strictEqual(State.getSpentStars(save), 9);
  assert.strictEqual(State.getAvailableStars(save), 3);
  const mods = State.computeModifiers(save);
  assert.strictEqual(mods.watchtowerDamageMult, 1.20);
  assert.strictEqual(mods.scoutHpMult, 1.20);
  assert.strictEqual(mods.napalmCooldownReduction, 10);

  const st = State.createGameState("town", "rick", "normal", save);
  assert.strictEqual(Sim.castGlobalNapalm(st, 500, 350), true);
  assert.strictEqual(st.skillCooldowns.napalm, 50, "Rank 2 Napalm pillar should cut CD from 60s to 50s");
  assert.strictEqual(Sim.castGlobalScouts(st, 520, 350), true);
  for (let i = 0; i < 22; i++) Sim.update(st, 0.05);
  const scouts = st.soldiers.filter((s) => s.isScout);
  assert.strictEqual(scouts.length, 2, "The workshop must not add more scouts");
  assert.strictEqual(scouts[0].style, "scout_vet", "Rank 2+ Scouts pillar must upgrade scouts to Veteran Ranger style!");
});

test("27. Perfect Wave Milestone Bonus awards +15 Scrap when Wave 1 clears with 0 leaks", () => {
  const save = State.defaultSave();
  const st = State.createGameState("level_1", "rick", "normal", save);
  st.scrap = 1500;
  const t1 = Sim.buildTower(st, "pad_1", "watchtower_1"); finishBuild(t1); Sim.upgradeTower(st, t1.id, "watchtower_2");
  const t2 = Sim.buildTower(st, "pad_2", "watchtower_1"); finishBuild(t2); Sim.upgradeTower(st, t2.id, "watchtower_2");
  const t3 = Sim.buildTower(st, "pad_4", "watchtower_1"); finishBuild(t3); Sim.upgradeTower(st, t3.id, "watchtower_2");
  Sim.buildTower(st, "pad_5", "barricade_1");
  st.waveIntermissionMax = 1e9; // keep Wave 2 out: its start resets the flag checked below
  finishAllBuilds(st);
  Sim.startNextWave(st, false);
  for (let i = 0; i < 1300 && !(st.waveTrackers[1] && st.waveTrackers[1].rewarded); i++) Sim.update(st, 0.05);
  assert.strictEqual(st.waveTrackers[1].rewarded, true, "Wave 1 tracker must resolve once all Wave 1 zombies die");
  assert.strictEqual(st.waveTrackers[1].leaks, 0, "Wave 1 must clear with 0 leaks");
  assert.strictEqual(st.perfectWaveAwarded, true, "Perfect wave bonus must award +15 Scrap");
});

test("28. Campaign Map-to-Map Progression Curve: Map 1 (1.0x) < Map 2 (1.20x) < Map 3 (1.40x) enemy HP", () => {
  const save = State.defaultSave();
  const s1 = State.createGameState("level_1", "rick", "normal", save);
  const s2 = State.createGameState("level_2", "rick", "normal", save);
  const s3 = State.createGameState("level_3", "rick", "normal", save);
  Sim.startNextWave(s1, false); Sim.update(s1, 0.1);
  Sim.startNextWave(s2, false); Sim.update(s2, 0.1);
  Sim.startNextWave(s3, false); Sim.update(s3, 0.1);
  const hp1 = s1.enemies[0].maxHp;
  const hp2 = s2.enemies[0].maxHp;
  const hp3 = s3.enemies[0].maxHp;
  assert.ok(hp1 < hp2 && hp2 < hp3, "Campaign map scaling must escalate cleanly: " + hp1 + " < " + hp2 + " < " + hp3);
});

test("29. Balanced Running Speeds & Endgame Tier-3/Tier-4 Pricing: Runners <= 62 px/s and Tier 3/4 reserved for late waves", () => {
  assert.ok(DH.DATA.ENEMIES.runner.speed <= 62 && DH.DATA.ENEMIES.runner.speed > DH.DATA.ENEMIES.walker.speed,
    "Runner should be brisker than walker but readable (<= 62 px/s)");
  assert.ok(DH.DATA.ENEMIES.crawler.speed <= 55, "Crawler speed should stay readable");
  for (const t of Object.values(DH.DATA.TOWERS)) {
    if (t.tier === 3) assert.ok(t.cost >= 240, t.id + " Tier 3 must be late-wave priced (>= 240)");
    if (t.tier === 4) assert.ok(t.cost >= 380, t.id + " Tier 4 must be endgame priced (>= 380)");
  }
  assert.ok(DH.DATA.heroXpForLevel(1) >= 440, "Hero XP curve must prevent instant over-leveling in Round 1");
});

// ===== Regression tests =====
function newBattle(levelId = "level_1", heroId = "rick", save = State.defaultSave()) {
  const st = State.createGameState(levelId, heroId, "normal", save);
  st._saveRef = save;
  st.scrap = 100000;
  return st;
}

function parkHero(st) {
  Object.assign(st.hero, { x: 1240, y: 60, homeX: 1240, homeY: 60 });
}

function spawn(st, type, pathIndex = 0) {
  st.spawnQueue.push({ type, path: pathIndex, delay: 0, isHordeBonus: true });
  Sim.update(st, 0.001);
  return st.enemies[st.enemies.length - 1];
}

function shotsPerSecond(towerId, hz, speed) {
  const st = newBattle();
  const tower = Sim.buildTower(st, "pad_4", "watchtower_1");
  tower.defId = towerId;
  tower.buildTimer = 0;
  parkHero(st);
  const dummy = spawn(st, "juggernaut");
  dummy.def = Object.assign({}, dummy.def, { speed: 0 });
  st.speed = speed;
  let shots = 0;
  const seconds = 20;
  for (let i = 0; i < (seconds * hz) / speed; i++) {
    Object.assign(dummy, { hp: 1e9, maxHp: 1e9, x: tower.x + 60, y: tower.y, knockZ: 0, knockVz: 0 });
    dummy.stunTimer = 1;
    st.noise = 0;
    const before = tower.cooldown;
    Sim.update(st, 1 / hz);
    if (tower.cooldown > before) shots++;
  }
  return shots / seconds;
}

test("30. Tower fire rate matches the data at every frame rate and game speed", () => {
  for (const id of ["minigun_nest", "crossbow_nest", "flamethrower", "watchtower_1"]) {
    const expected = 1 / DH.DATA.TOWERS[id].fireRate;
    for (const [hz, speed] of [[60, 1], [60, 2], [144, 1], [144, 2]]) {
      const actual = shotsPerSecond(id, hz, speed);
      assert.ok(Math.abs(actual / expected - 1) < 0.05, `${id} at ${hz} Hz ${speed}x: ${actual} instead of ${expected}`);
    }
  }
});

test("31. Infected fighters turn on the path where they fell", () => {
  const st = newBattle("level_3");
  parkHero(st);
  st.laneBarriers[0].status = "breached";
  st.corpses.push({ id: "c1", x: 576, y: 512, timer: 0.01, maxTimer: 3 });
  Sim.update(st, 0.05);
  const turned = st.enemies.find((e) => e.typeId === "turned");
  assert.strictEqual(turned.pathIndex, 1);
  for (let i = 0; i < 20; i++) Sim.update(st, 0.05);
  assert.ok(turned.y > 480, "Must stay on the southern path, y=" + turned.y);
});

test("32. A weak slow never prolongs a strong one", () => {
  const st = newBattle();
  parkHero(st);
  const e = spawn(st, "walker");
  const P = DH.ENGINE.SimParts;
  P.applySlow(e, 0.5, 1);
  assert.ok(Math.abs(e.slowFactor - 0.5) < 1e-9);
  for (let i = 0; i < 40; i++) { P.applySlow(e, 0.18, 0.55); Sim.update(st, 0.05); }
  assert.ok(Math.abs(e.slowFactor - 0.82) < 1e-9, "Only the weak slow may remain, factor=" + e.slowFactor);
  for (let i = 0; i < 20; i++) Sim.update(st, 0.05);
  assert.strictEqual(e.slowFactor, 1);
});

test("33. Kills by burning and ground zones count for the tower", () => {
  const st = newBattle();
  parkHero(st);
  const tower = Sim.buildTower(st, "pad_9", "chem_1");
  const e = spawn(st, "walker");
  e.hp = 1;
  DH.ENGINE.SimParts.applyBurn(e, 50, 2, { tower });
  Sim.update(st, 0.1);
  assert.strictEqual(tower.kills, 1);
  const e2 = spawn(st, "walker");
  e2.hp = 1;
  st.zones.push({ id: "z", type: "fire", x: e2.x, y: e2.y, radius: 60, dps: 50, slow: 0, life: 3, maxLife: 3, tower });
  for (let i = 0; i < 4; i++) Sim.update(st, 0.1);
  assert.strictEqual(tower.kills, 2);
});

test("34. Tower upgrades must follow the upgrade path", () => {
  const st = newBattle();
  const tower = Sim.buildTower(st, "pad_1", "watchtower_1");
  assert.strictEqual(Sim.upgradeTower(st, tower.id, "minigun_nest"), false);
  assert.strictEqual(Sim.upgradeTower(st, tower.id, "watchtower_2"), false, "Not while it is being built");
  finishBuild(tower);
  assert.strictEqual(Sim.upgradeTower(st, tower.id, "watchtower_2"), true);
});

test("35. A second fighter keeps holding the enemy when the first one falls", () => {
  const st = newBattle();
  parkHero(st);
  Sim.buildTower(st, "pad_4", "barricade_1");
  finishAllBuilds(st);
  const e = spawn(st, "swat");
  const [a, b] = st.soldiers;
  Object.assign(e, { x: a.homeX, y: a.homeY, engagedBy: a.id });
  for (const s of [a, b]) Object.assign(s, { x: e.x + 20, y: e.y, engagedEnemyId: e.id });
  a.alive = false; a.engagedEnemyId = null; a.respawnTimer = 9;
  Sim.update(st, 0.02);
  Sim.update(st, 0.02);
  const heldAt = e.pathDist;
  for (let i = 0; i < 20; i++) Sim.update(st, 0.05);
  assert.ok(e.engagedBy && e.engagedBy !== a.id, "Another fighter must take over");
  assert.ok(e.pathDist - heldAt < 1, "Enemy must not walk on");
});

test("36. All stars of the main game pay for exactly the whole workshop", () => {
  const cost = DH.DATA.UPGRADE_PILLARS.reduce((sum, p) => sum + p.costs.reduce((a, c) => a + c, 0), 0);
  assert.strictEqual(DH.DATA.LEVEL_ORDER.length, DH.DATA.WORLD_ROUTE.length);
  assert.strictEqual(State.maxStars(), cost);
});

test("37. A running battle survives closing the browser", () => {
  for (const heroId of DH.DATA.HERO_ORDER) {
    const save = State.defaultSave();
    const st = newBattle("level_2", heroId, save);
    st.pads.slice(0, 5).forEach((p, i) => Sim.buildTower(st, p.id, DH.DATA.BASE_TOWER_ORDER[i] + "_1"));
    for (let w = 0; w < 3; w++) Sim.startNextWave(st, false);
    for (let i = 0; i < 300; i++) Sim.update(st, 0.05);
    assert.strictEqual(st.screen, "playing");
    assert.strictEqual(DH.ENGINE.Mission.store(st, save), true);

    const loaded = DH.ENGINE.Mission.restore(DH.ENGINE.Mission.load(), State.loadSave());
    assert.strictEqual(loaded.paused, true);
    for (const key of ["waveIndex", "lives", "scrap", "noise"]) assert.strictEqual(loaded[key], st[key], key);
    assert.strictEqual(loaded.towers.length, 5);
    assert.strictEqual(loaded.enemies.length, st.enemies.filter((e) => e.alive).length);
    assert.strictEqual(loaded.spawnQueue.length, st.spawnQueue.length);
    assert.strictEqual(loaded.laneBarriers[0].status, st.laneBarriers[0].status);
    assert.strictEqual(loaded.hero.level, st.hero.level);
    assert.strictEqual(loaded.soldiers.length, st.soldiers.length);
    assert.strictEqual(loaded.pads.filter((p) => p.towerId).length, 5);

    loaded.paused = false;
    loaded.lives = 1000;
    for (let i = 0; i < 3000; i++) Sim.update(loaded, 0.05);
    assert.ok(Number.isFinite(loaded.scrap) && Number.isFinite(loaded.hero.x) && loaded.waveIndex > st.waveIndex);
  }
  DH.ENGINE.Mission.clear();
  assert.strictEqual(DH.ENGINE.Mission.load(), null);
});

test("38. Old, damaged and foreign saves are handled safely", () => {
  const old = State.normalizeSave({ starsEarned: 5, levelStars: { level_1: 3 }, hardCompleted: { level_1: true }, apocCompleted: { level_1: true } });
  assert.strictEqual(old.starsEarned, 5, "Bonus stars of older versions are kept");
  assert.strictEqual(old.apocCompleted.level_1, true);
  const odd = State.normalizeSave({
    starsEarned: 9999, heroProgress: { rick: { level: "<b>", xp: -5 } }, heroSkills: { rick: { rick_gun: 99, x: 1 } }, selectedHero: "nobody",
  });
  assert.strictEqual(odd.starsEarned, State.maxStars());
  assert.strictEqual(odd.heroProgress.rick.level, 1);
  assert.strictEqual(odd.heroSkills.rick.rick_gun, 3);
  assert.strictEqual(odd.selectedHero, "rick");
  assert.throws(() => State.normalizeSave(null));
  fakeStorage.deadhold_td_save_v2 = "{kaputt";
  assert.strictEqual(State.loadSave().starsEarned, 0);
  assert.strictEqual(fakeStorage.deadhold_td_save_v2_defekt, "{kaputt");
  delete fakeStorage.deadhold_td_save_v2;
});

test("39. Barricade fighters appear only when the tower is finished", () => {
  const st = newBattle();
  Sim.buildTower(st, "pad_1", "barricade_1");
  for (let i = 0; i < 10; i++) Sim.update(st, 0.05);
  assert.strictEqual(st.soldiers.length, 0, "Nobody may come out of a building site");
  assert.strictEqual(DH.ENGINE.Mission.store(st, State.defaultSave()), true);
  const loaded = DH.ENGINE.Mission.restore(DH.ENGINE.Mission.load(), State.defaultSave());
  loaded.paused = false;
  finishAllBuilds(loaded);
  assert.strictEqual(loaded.soldiers.length, 3, "Also after leaving and coming back while building");
  DH.ENGINE.Mission.clear();
});

test("40. Every map limits the tower level", () => {
  const reachable = [1, 2, 2, 3, 3, 4, 4, 4, 4, 4, 4, 4];
  for (const lid of DH.DATA.LEVEL_ORDER) {
    const st = newBattle(lid);
    st.scrap = 5000;
    const tower = Sim.buildTower(st, st.pads[0].id, "watchtower_1");
    for (let i = 0; i < 5; i++) {
      finishBuild(tower);
      const next = DH.DATA.TOWERS[tower.defId].upgradesTo;
      if (next && next[0]) Sim.upgradeTower(st, tower.id, next[0]);
    }
    assert.strictEqual(DH.DATA.TOWERS[tower.defId].tier, reachable[DH.DATA.LEVELS[lid].place - 1], lid);
  }
});

test("41. A battle can be continued before the first tower and the first wave", () => {
  const save = State.defaultSave();
  assert.strictEqual(DH.ENGINE.Mission.store(newBattle("level_1", "rick", save), save), true);
  const data = DH.ENGINE.Mission.load();
  assert.ok(data && DH.ENGINE.Mission.restore(data, save));
  assert.strictEqual(DH.ENGINE.Mission.hasProgress(data), false, "Nothing to lose yet, so no question before a new start");
  DH.ENGINE.Mission.clear();
});

test("42. Every level has its own place on the world map", () => {
  const places = DH.DATA.LEVEL_ORDER.map((lid) => DH.DATA.LEVELS[lid].place);
  assert.strictEqual(new Set(places).size, places.length);
  for (const lid of DH.DATA.LEVEL_ORDER) {
    assert.ok(DH.DATA.placeOf(DH.DATA.LEVELS[lid]) && DH.DATA.seasonOf(DH.DATA.LEVELS[lid]), lid);
  }
});

test("43. Upgrades bought at the old prices are refunded instead of left unpaid", () => {
  const old = Object.assign(State.defaultSave(), { starsEarned: 4, boughtUpgrades: { up_wt: 3 } });
  const save = State.normalizeSave(old);
  assert.strictEqual(State.getAvailableStars(save), 4);
});

test("44. Slows and stuns stay within their limits", () => {
  const st = newBattle();
  const e = spawn(st, "walker");
  DH.ENGINE.SimParts.applySlow(e, 0.9, 5);
  DH.ENGINE.SimParts.applyStun(e, 9);
  assert.strictEqual(e.slowFactor, 0.5);
  assert.strictEqual(e.stunTimer, 2);
});

test("45. Towers, specializations, skills and heroes are unlocked step by step", () => {
  const can = (lid, base) => !!Sim.buildTower(newBattle(lid), DH.DATA.LEVELS[lid].buildPads[0].id, base + "_1");
  assert.strictEqual(DH.DATA.BASE_TOWER_ORDER.filter((b) => can("atlanta", b)).sort().join(), "barricade,watchtower");
  assert.ok(can("quarry", "artillery") && !can("quarry", "chem") && can("lab", "chem") && !can("lab", "traps") && can("level_1", "traps"));

  const farm = newBattle("level_2");
  const spec = (base) => Sim.isTierAllowed(farm, Object.values(DH.DATA.TOWERS).find((t) => t.baseType === base && t.tier === 4));
  assert.strictEqual(spec("watchtower"), true);
  assert.strictEqual(spec("chem"), false);

  assert.strictEqual(Sim.castGlobalNapalm(newBattle("level_1"), 500, 300), false);
  assert.strictEqual(Sim.castGlobalNapalm(newBattle("town"), 500, 300), true);

  const save = State.defaultSave();
  assert.strictEqual(State.isHeroUnlocked(save, "daryl"), false);
  save.levelStars.quarry = 1;
  assert.strictEqual(State.isHeroUnlocked(save, "daryl"), true);
  save.heroProgress.michonne.level = 2;
  assert.strictEqual(State.isHeroUnlocked(save, "michonne"), true, "Already levelled heroes of older saves stay");
  save.heroProgress.negan.level = 5;
  assert.strictEqual(State.isHeroUnlocked(save, "negan"), false, "Negan is the reward for the last map");
  save.levelStars.railyard = 1;
  assert.strictEqual(State.isHeroUnlocked(save, "negan"), true);
});

const run = (st, seconds) => { for (let i = 0; i < seconds * 20; i++) Sim.update(st, 0.05); };

test("46. Tank: fires once at a group when the hero gets there", () => {
  const st = newBattle("atlanta");
  const tank = st.level.special.tank;
  Object.assign(st.hero, { x: tank.x, y: tank.y + 20, homeX: tank.x, homeY: tank.y + 20 });
  run(st, 1);
  assert.strictEqual(st.events.tankUsed, false, "Nothing to shoot at");
  for (let i = 0; i < 4; i++) spawn(st, "walker");
  run(st, 1);
  assert.strictEqual(st.events.tankUsed, true);
  assert.ok(st.stats.kills >= 3);
});

test("47. Night: towers away from the camp fires see less", () => {
  const st = newBattle("quarry");
  const range = (pad) => Sim.getEffectiveTowerStats(st, Sim.buildTower(st, pad, "watchtower_1")).range;
  assert.ok(range("q_pad_6") < range("q_pad_5"));
});

test("48. Self-destruction: costs lives, kills walkers and only hurts the boss", () => {
  const st = newBattle("lab");
  st.lives = 40;
  st.waveIndex = st.totalWaves - 1;
  Sim.startNextWave(st, false);
  assert.strictEqual(st.events.countdown, 150);
  st.spawnQueue = [];
  spawn(st, "walker");
  const boss = spawn(st, "juggernaut");
  st.events.countdown = 0.01;
  Sim.update(st, 0.05);
  assert.strictEqual(st.lives, 32);
  assert.strictEqual(st.enemies.filter((e) => e.alive).map((e) => e.typeId).join(), "juggernaut");
  assert.ok(boss.hp > 0 && boss.hp < boss.maxHp * 0.7);
});

test("49. Herd: a part of it passes by a quiet camp, but not a loud one", () => {
  const leaving = (noise) => {
    const st = newBattle("level_1");
    parkHero(st);
    st.lives = 1000;
    st.waveIndex = 5;
    st.laneBarriers[0].status = "breached";
    Sim.startNextWave(st, false);
    st.spawnQueue = st.spawnQueue.filter((q) => q.herdIndex !== undefined);
    let max = 0;
    for (let i = 0; i < 400; i++) { st.noise = noise; Sim.update(st, 0.05); max = Math.max(max, st.enemies.filter((e) => e.leaving).length); }
    return max;
  };
  assert.ok(leaving(0) >= 5);
  assert.strictEqual(leaving(60), 0);
});

test("50. Cover: shooters take less damage behind it", () => {
  const st = newBattle("town");
  const cover = st.level.special.cover;
  const e = spawn(st, "raider");
  const hit = () => { const before = e.hp; DH.ENGINE.SimParts.damageEnemy(st, e, 100, "physical", 0, {}); return before - e.hp; };
  Object.assign(e, { x: 10, y: 10 });
  const open = hit();
  Object.assign(e, cover.spots[0]);
  assert.ok(hit() < open * 0.75);
});

test("51. Eastern road and arena paths open in their wave", () => {
  for (const [lid, wave] of [["level_2", 6], ["wallcity", 5]]) {
    const st = newBattle(lid);
    assert.strictEqual(DH.ENGINE.SimParts.isPathOpen(st, 2), false);
    st.waveIndex = wave - 1;
    Sim.startNextWave(st, false);
    assert.strictEqual(DH.ENGINE.SimParts.isPathOpen(st, 2), true, lid);
  }
});

test("52. Sirens raise the noise until the hero switches them off", () => {
  const st = newBattle("field");
  parkHero(st);
  st.waveIndex = 3;
  Sim.startNextWave(st, false);
  st.spawnQueue = [];
  run(st, 5);
  assert.ok(st.noise > 15, "noise " + st.noise);
  for (const [i, s] of st.level.special.sirens.entries()) {
    Object.assign(st.hero, { x: s.x, y: s.y, homeX: s.x, homeY: s.y });
    run(st, 2);
    assert.strictEqual(st.events.sirens[i], false);
  }
});

test("53. Roof: walkers fall down at the hole and go on from there", () => {
  const st = newBattle("market");
  parkHero(st);
  const hole = st.level.special.holes[1];
  st.spawnQueue.push({ type: "walker", path: 0, delay: 0, hole: 1, isHordeBonus: true });
  Sim.update(st, 0.01);
  const e = st.enemies[0];
  assert.ok(e.knockZ > 150);
  run(st, 2);
  assert.strictEqual(e.knockZ, 0);
  assert.ok(Math.hypot(e.x - hole.x, e.y - hole.y) < 130 && e.pathDist > 300);
});

test("54. Snipers hit defenders until a watchtower keeps them down", () => {
  const st = newBattle("railyard");
  st.waveIndex = 5;
  const spot = st.level.special.snipers[2];
  Object.assign(st.hero, { x: spot.x, y: spot.y - 60, homeX: spot.x, homeY: spot.y - 60 });
  const far = spawn(st, "walker");
  far.def = Object.assign({}, far.def, { speed: 0 });
  run(st, 8);
  assert.ok(st.hero.hp < st.hero.maxHp);
  finishBuild(Sim.buildTower(st, "r_pad_11", "watchtower_2"));
  run(st, 0.1);
  assert.strictEqual(st.events.snipers[2].suppressed, true);
});

test("55. Specials survive closing the browser", () => {
  const save = State.defaultSave();
  const st = newBattle("lab", "rick", save);
  st.waveIndex = st.totalWaves - 1;
  Sim.startNextWave(st, false);
  run(st, 3);
  DH.ENGINE.Mission.store(st, save);
  const loaded = DH.ENGINE.Mission.restore(DH.ENGINE.Mission.load(), save);
  assert.strictEqual(loaded.events.countdown, st.events.countdown);
  DH.ENGINE.Mission.clear();
});

test("56. Minibosses cannot be killed or stopped by one lucky hit", () => {
  const st = newBattle("atlanta");
  const mini = spawn(st, "mini_tanker");
  DH.ENGINE.SimParts.applyStun(mini, 5);
  DH.ENGINE.SimParts.applySlow(mini, 0.9, 5);
  assert.strictEqual(mini.stunTimer, 0.5);
  assert.strictEqual(mini.slowFactor, 0.75);
});

test("57. Every map has cover for its hidden path, its own background sounds and wrecks clear of the pads", () => {
  for (const lid of DH.DATA.LEVEL_ORDER) {
    const lvl = DH.DATA.LEVELS[lid];
    assert.ok(DH.ENGINE.Ambience.SCENES[lvl.ambience], lid + " has no background sounds");
    for (const b of lvl.laneBarriers || []) {
      assert.ok(DH.DATA.COVERS[b.id], b.id + " has no cover");
      for (const prop of DH.DATA.COVERS[b.id].props) {
        const hidden = lvl.buildPads.filter((p) => Math.abs(p.x - prop.x) < 45 && p.y > prop.y - prop.h && p.y < prop.y + 25);
        assert.strictEqual(hidden.length, 0, prop.image + " hides a pad");
      }
    }
    for (const s of lvl.scavengeSpots) {
      for (const p of lvl.buildPads) assert.ok(Math.hypot(p.x - s.x, p.y - s.y) > 66, lid + ": " + s.name + " stands on " + p.id);
    }
  }
});

test("58. A click on the tank sends the hero there and it fires at the next group", () => {
  const st = newBattle("atlanta");
  const tank = st.level.special.tank;
  assert.strictEqual(Sim.commandHeroUse(st, tank.x + 200, tank.y), false);
  assert.strictEqual(Sim.commandHeroUse(st, tank.x + 30, tank.y - 20), true);
  st.enemies = [];
  run(st, 12);
  assert.ok(DH.ENGINE.SimParts.heroInTank(st, tank), "hero must reach the tank");
  assert.strictEqual(st.events.tankUsed, false);
  for (let i = 0; i < 4; i++) spawn(st, "walker");
  run(st, 0.1);
  assert.strictEqual(st.events.tankUsed, true);
  assert.strictEqual(Sim.usableAt(st, tank.x, tank.y), null);
});

test("59. Noise makes the dead faster from 50 % and 80 % on", () => {
  const way = (noise) => {
    const st = newBattle("atlanta");
    parkHero(st);
    const e = spawn(st, "walker");
    const from = e.pathDist;
    for (let i = 0; i < 40; i++) { st.noise = noise; Sim.update(st, 0.05); }
    return e.pathDist - from;
  };
  const quiet = way(20);
  assert.ok(Math.abs(way(60) / quiet - 1.08) < 0.01);
  assert.ok(Math.abs(way(90) / quiet - 1.15) < 0.01);
});

test("60. Volume: older saves keep their choice, broken values are repaired", () => {
  const old = JSON.parse(JSON.stringify(State.defaultSave()));
  delete old.volume;
  old.musicMuted = true;
  assert.deepStrictEqual({ ...State.normalizeSave(old).volume }, { master: 10, sfx: 10, music: 0, ambient: 10 });
  const s = State.normalizeSave(Object.assign(State.defaultSave(), { volume: { master: 3, sfx: 99, music: "x" } }));
  assert.deepStrictEqual({ ...s.volume }, { master: 3, sfx: 10, music: 0, ambient: 10 });
});

test("61. The workshop shows the values the towers really have", () => {
  for (const pillar of DH.DATA.UPGRADE_PILLARS) {
    for (let rank = 0; rank <= pillar.maxRank; rank++) {
      const save = State.defaultSave();
      save.boughtUpgrades[pillar.id] = rank;
      for (const ex of pillar.examples) {
        if (!ex.towerId) continue;
        const st = newBattle("atlanta", "rick", save);
        const tower = Sim.buildTower(st, st.pads[0].id, "watchtower_1");
        tower.defId = ex.towerId;
        const def = DH.DATA.TOWERS[ex.towerId];
        const real = def.isBarricade ? Math.round(def.soldierHp * st.mods.barricadeHpMult) : Sim.getEffectiveTowerStats(st, tower).damage;
        assert.strictEqual(ex.value(rank), real, ex.towerId + " rank " + rank);
      }
    }
  }
});

test("62. A battle stored by the previous version in the middle of a breach goes on", () => {
  const save = State.defaultSave();
  const st = newBattle("quarry", "rick", save);
  for (let w = 0; w < 3; w++) Sim.startNextWave(st, false);
  run(st, 4);
  const old = JSON.parse(JSON.stringify(DH.ENGINE.Mission.snapshot(st)));
  delete old.state.noiseWarned;
  old.barriers[0].clearedPatches = { 0: true };
  old.barriers[0].breachers = [1, 2, 3, 4].map((i) => ({ typeId: "walker", x: 20 * i, y: 500, targetX: 90, targetY: 500, arrived: false, facing: 1, animPhase: 0, lungeTimer: 0 }));
  const loaded = DH.ENGINE.Mission.restore(old, save);
  loaded.paused = false;
  run(loaded, 14);
  assert.strictEqual(loaded.laneBarriers[0].status, "breached");
  assert.ok(loaded.enemies.every((e) => Number.isFinite(e.x) && Number.isFinite(e.pathDist)));
});

test("63. Every map has six places to search, and all of them can be reached with the mouse", () => {
  for (const lid of DH.DATA.LEVEL_ORDER) {
    const st = newBattle(lid);
    assert.ok(st.level.lootScrap > 0, lid);
    assert.strictEqual(new Set(st.scavengeSpots.map((s) => s.id)).size, 6, lid + ": ids must be unique");
    for (const s of st.scavengeSpots) {
      assert.strictEqual(lootAt(st, s.x, s.y), s, lid + ": " + s.name + " is hidden behind another spot");
      assert.ok(!(s.x > 1005 && s.y > 590) && !(s.x < 485 && s.y > 635), lid + ": " + s.name + " lies under the panels");
    }
    assert.ok(DH.DATA.LIFE[lid], lid + " has no life in the background");
  }
});

test("64. Every place on a map can bring everything: loot with a bonus, a few parts, nothing or only noise", () => {
  assert.ok(Math.abs(DH.DATA.LOOT_FINDS.reduce((sum, f) => sum + f.chance, 0) - 1) < 1e-9);
  const search = (index) => {
    const st = newBattle("atlanta");
    st.waveIndex = 1;
    const spot = st.scavengeSpots[index];
    const before = st.scrap;
    DH.ENGINE.SimParts.completeScavenge(st, spot);
    assert.strictEqual(spot.looted, true);
    assert.strictEqual(lootAt(st, spot.x, spot.y), null);
    return (spot.alarm > 0 ? "alarm " : "") + (st.scrap - before) + "/" + st.noise;
  };
  for (let index = 0; index < 6; index++) {
    const results = new Set(Array.from({ length: 300 }, () => search(index)));
    // Rick finds 15 % more than the 43 of Atlanta
    assert.deepStrictEqual([...results].sort(), ["0/20", "17/20", "49/30", "alarm 0/45"], "place " + index);
  }
});

test("65. Searching is loud, and searching again too soon is punished", () => {
  const st = newBattle("level_1");
  parkHero(st);
  st.waveIndex = 1;
  const restoreFinds = onlyFind("cooldown");
  const loot = () => {
    const before = st.noise;
    DH.ENGINE.SimParts.completeScavenge(st, { id: "x", name: "x", type: "police", x: 600, y: 300 });
    return st.noise - before;
  };
  const first = loot();
  assert.strictEqual(first, 30);
  st.noise = 0;
  assert.ok(loot() > first * 1.5, "the second search in a row must be louder");
  st.noise = 0;
  run(st, 45);
  st.noise = 0;
  assert.strictEqual(loot(), first, "after a pause it is forgotten");
  run(st, 5);
  assert.strictEqual(st.noise, first, "the noise lingers for a moment");
  loot();
  loot();
  restoreFinds();
  assert.strictEqual(st.hordesTriggered, 1, "three searches in a row call a horde");
});

test("66. Every tower starts with a short range that reaches the road and grows with each level", () => {
  const T = DH.DATA.TOWERS;
  for (const base of DH.DATA.BASE_TOWER_ORDER) {
    const [one, two, three] = [1, 2, 3].map((n) => T[base + "_" + n]);
    assert.ok(one.range <= 150 && two.range >= one.range + 15 && three.range >= two.range + 15, base);
    for (const id of three.upgradesTo) assert.ok(T[id].range > three.range, id);
    for (const lid of DH.DATA.LEVEL_ORDER) {
      const st = newBattle(lid);
      for (const p of st.pads) assert.ok(DH.UTIL.nearestPointOnPaths(st.paths, p.x, p.y).dist < one.range, lid + " " + p.id);
    }
  }
});

test("67. A boss warns, then knocks out nearby towers for a moment and gets faster when wounded", () => {
  const st = newBattle("lab");
  parkHero(st);
  const tower = finishBuild(Sim.buildTower(st, "l_pad_1", "watchtower_1")) || st.towers[0];
  run(st, 0.1);
  const boss = spawn(st, "juggernaut");
  Object.assign(boss, { x: tower.x, y: tower.y - 60, slamTimer: 0 });
  Sim.update(st, 0.02);
  assert.ok(boss.slamWindup > 0 && !(tower.stunTimer > 0), "first the warning");
  run(st, 1.1);
  assert.ok(tower.stunTimer > 1);
  const kills = boss.hp;
  run(st, 1);
  assert.strictEqual(boss.hp, kills, "a knocked out tower does not shoot");
  run(st, 3);
  assert.ok(!(tower.stunTimer > 0));
  boss.hp = boss.maxHp * 0.4;
  Sim.update(st, 0.02);
  assert.strictEqual(boss.enraged, true);
  for (const def of Object.values(DH.DATA.ENEMIES)) if (def.isBoss) assert.ok(def.slam && def.enrageSpeed > 1, def.id);
});

test("68. The next wave can be called at the start and in the pause, but not in the middle of a wave", () => {
  const st = newBattle("atlanta");
  assert.strictEqual(Sim.canCallWave(st), true);
  Sim.startNextWave(st, false);
  assert.strictEqual(Sim.canCallWave(st), false);
  st.waveIntermissionTimer = 5;
  assert.strictEqual(Sim.canCallWave(st), true);
  st.waveIndex = st.totalWaves;
  assert.strictEqual(Sim.canCallWave(st), false);
});

test("69. Blasts throw walkers into the air, but bosses and minibosses stay on the ground", () => {
  const st = newBattle("lab");
  parkHero(st);
  for (const type of ["walker", "juggernaut", "mini_colossus"]) {
    const e = spawn(st, type);
    DH.ENGINE.SimParts.applyBlastKnockback(st, e, e.x + 10, e.y, 400);
    assert.strictEqual(e.knockZ > 0, type === "walker", type);
  }
});

test("70. A fallen barricade fighter stays away for more than ten seconds", () => {
  const T = DH.DATA.TOWERS;
  for (const def of Object.values(T)) if (def.isBarricade) assert.ok(def.respawnTime > 10, def.id);
  const st = newBattle("lab");
  parkHero(st);
  Sim.buildTower(st, "l_pad_1", "barricade_1");
  finishAllBuilds(st);
  const s = st.soldiers[0];
  DH.ENGINE.SimParts.damageFriendly(st, s, 9999, false);
  assert.strictEqual(s.alive, false);
  run(st, T.barricade_1.respawnTime - 1);
  assert.strictEqual(s.alive, false);
  run(st, 1.5);
  assert.strictEqual(s.alive, true);
});

test("71. The start window tells what a difficulty really does on this map", () => {
  for (const lid of DH.DATA.LEVEL_ORDER) for (const id of DH.DATA.DIFFICULTY_ORDER) {
    const shown = Object.fromEntries(DH.DATA.difficultyEffects(DH.DATA.LEVELS[lid], id).map((e) => [e.label, e.value]));
    const battle = (d) => State.createGameState(lid, "rick", d, State.defaultSave());
    const st = battle(id);
    const hp = spawn(st, "juggernaut").maxHp / spawn(battle("normal"), "juggernaut").maxHp;
    assert.strictEqual(shown["Deine Leben"], String(st.lives), lid + " " + id);
    assert.strictEqual(shown["Startschrott"], String(st.scrap), lid + " " + id);
    const signed = Number(shown["Gegner-Leben"].replace("−", "-").replace(/[^\d-]/g, ""));
    assert.ok(Math.abs(signed - (hp - 1) * 100) < 0.7, lid + " " + id + " " + signed + " " + hp);
  }
});

test("72. Calling a wave early takes the skipped seconds off everything that recharges", () => {
  const st = newBattle("town");
  st.waveIndex = 1;
  st.waveIntermissionTimer = 15;
  st.skillCooldowns.scouts = 3;
  st.skillCooldowns.napalm = 60;
  st.hero.ultimateCooldown = 30;
  Sim.startNextWave(st, true);
  assert.strictEqual(st.skillCooldowns.scouts, 0);
  assert.strictEqual(st.skillCooldowns.napalm, 42, "a long one loses at least 30 %");
  assert.strictEqual(st.hero.ultimateCooldown, 15);
});

test("73. A group in the same trap does not twitch in step", () => {
  const st = newBattle("lab");
  parkHero(st);
  const group = [0, 1, 2, 3].map(() => { const e = spawn(st, "walker"); e.hp = e.maxHp = 9999; e.def = Object.assign({}, e.def, { speed: 0 }); return e; });
  st.zones.push({ id: "z", type: "wire", x: group[0].x, y: group[0].y, radius: 200, dps: 20, slow: 0.2, life: 6, maxLife: 6 });
  let twitching = 0, together = 0;
  for (let i = 0; i < 100; i++) {
    Sim.update(st, 0.05);
    const active = group.filter((e) => e.hitAnimTimer > 0 && e.hitAnimTimer < e.hitDur).length;
    if (active) twitching++;
    if (active === 4) together++;
  }
  assert.ok(twitching > 5, "they must still react");
  assert.ok(together < twitching / 3, together + " of " + twitching);
  const lost = group.map((e) => 9999 - e.hp);
  assert.ok(Math.min(...lost) > 80 && Math.max(...lost) < 130, "everybody takes the same damage: " + lost);
});

test("74. What one sees is what one clicks: towers, pads and spots answer on their whole picture", () => {
  const pick = DH.ENGINE.Picking.pick;
  for (const lid of DH.DATA.LEVEL_ORDER) {
    const st = newBattle(lid);
    parkHero(st);
    for (const p of st.pads) for (const [dx, dy] of [[0, 0], [22, 0], [-22, 0], [0, 14], [0, -14]]) {
      const hit = pick(st, p.x + dx, p.y + dy);
      assert.ok(hit && hit.target === p, lid + " " + p.id + " " + dx + "/" + dy);
    }
    st.scrap = 99999;
    for (const p of st.pads) Sim.buildTower(st, p.id, "watchtower_1");
    for (const t of st.towers) for (const dy of [15, 0, -20, -40]) {
      const hit = pick(st, t.x, t.y + dy);
      assert.ok(hit && hit.target === t, lid + " " + t.padId + " " + dy);
    }
    for (const s of st.scavengeSpots) assert.strictEqual(lootAt(st, s.x, s.y), s, lid + ": a tower covers " + s.name);
  }
});

test("75. Nothing about a place gives away what is inside", () => {
  for (const lid of DH.DATA.LEVEL_ORDER) for (const s of newBattle(lid).scavengeSpots) {
    for (const key of ["scrapReward", "bonusType", "bonusText"]) assert.ok(!(key in s), lid + ": " + s.name + " " + key);
  }
  for (const id of ["heal", "ammo", "cooldown"]) {
    const restoreFinds = onlyFind(id);
    const st = newBattle("town");
    st.hero.hp = 1;
    st.skillCooldowns.napalm = 30;
    DH.ENGINE.SimParts.completeScavenge(st, st.scavengeSpots[5]);
    restoreFinds();
    assert.deepStrictEqual([st.hero.hp === st.hero.maxHp, st.ammoBuffTimer > 0, st.skillCooldowns.napalm < 30], [id === "heal", id === "ammo", id === "cooldown"], id);
  }
});

test("76. Napalm: a row of bombs hits everybody in the circle once, nobody outside, and survives closing the browser", () => {
  const cfg = DH.DATA.GLOBAL_SKILLS.napalm;
  const st = newBattle("town");
  parkHero(st);
  const at = (x, y) => { const e = spawn(st, "juggernaut"); Object.assign(e, { x, y, stunTimer: 9 }); return e; };
  const inside = [-90, -40, 0, 45, 95].map((dx) => at(600 + dx, 300));
  const outside = at(600 + cfg.radius + 80, 300);
  assert.strictEqual(Sim.castGlobalNapalm(st, 600, 300), true);
  run(st, 0.3);
  const copy = DH.ENGINE.Mission.restore(DH.ENGINE.Mission.snapshot(st), State.defaultSave());
  assert.strictEqual(copy.airstrikes.length, 1);
  run(st, 0.65);
  for (const e of inside) {
    const lost = e.maxHp - e.hp;
    assert.ok(lost >= cfg.impactDamage && lost < cfg.impactDamage * 1.5, "one bomb each: " + lost);
  }
  assert.strictEqual(outside.hp, outside.maxHp);
  assert.strictEqual(Sim.castGlobalNapalm(st, 600, 300), false, "it has to recharge");
});

test("77. Later maps start with more scrap", () => {
  const scrap = DH.DATA.LEVEL_ORDER.map((lid) => DH.DATA.LEVELS[lid].startingScrap);
  scrap.forEach((v, i) => assert.ok(i === 0 || v > scrap[i - 1], "map " + (i + 1) + ": " + scrap.join(", ")));
});

test("78. Nobody ever comes out of the place the player protects", () => {
  for (const lid of DH.DATA.LEVEL_ORDER) {
    const paths = DH.DATA.LEVELS[lid].rawPaths;
    const goals = paths.map((p) => p[p.length - 1]);
    paths.forEach((p, i) => goals.forEach((g) => {
      const d = Math.hypot(g.x - p[0].x, g.y - p[0].y);
      assert.ok(d > 150, lid + " path " + i + " starts " + Math.round(d) + " away from a goal");
    }));
  }
});

test("79. Every new way is announced a wave ahead and leaves time to react, on every map", () => {
  const Parts = DH.ENGINE.SimParts;
  let ways = 0;
  for (const lid of DH.DATA.LEVEL_ORDER) {
    const st = newBattle(lid);
    st.lives = st.maxLives = 1e6;
    const alerts = [];
    const before = DH.UI.showAlert;
    DH.UI.showAlert = (text) => alerts.push(text);
    try {
      const told = {};
      const first = {};
      const seen = new Set();
      const starts = {};
      for (let i = 0; i < 40000 && st.waveIndex < 8; i++) {
        if (st.waveIndex === 0) Sim.startNextWave(st, false);
        Parts.newPaths(st).forEach((n) => { if (told[n.path] === undefined) told[n.path] = st.time; });
        Sim.update(st, 0.05);
        if (starts[st.waveIndex] === undefined) starts[st.waveIndex] = st.time;
        st.enemies.forEach((e) => {
          if (!e.waveNum || seen.has(e.id)) return;
          seen.add(e.id);
          if (first[e.pathIndex] === undefined) first[e.pathIndex] = { time: st.time, wave: e.waveNum };
        });
        st.enemies.forEach((e) => { e.hp = 0; });
        st.enemies.length = 0;
        st.corpses.length = 0;
      }
      st.paths.forEach((p, i) => {
        if (i === 0) return;
        ways++;
        assert.ok(first[i], lid + " path " + i + " is never used");
        assert.ok(first[i].time - told[i] > 30, lid + " path " + i + " warned only " + (first[i].time - told[i]));
        assert.ok(first[i].time - starts[first[i].wave] > 11, lid + " path " + i + " comes too soon after its wave starts");
        assert.ok(alerts.some((a) => a.includes("Ab Welle " + first[i].wave) && a.includes(Parts.sideText(st, i))), lid + " path " + i + " has no message");
      });
    } finally { DH.UI.showAlert = before; }
  }
  assert.ok(ways >= 11, "ways " + ways);
  assert.strictEqual(Parts.sideText(newBattle("level_2"), 2), "von rechts unten");
});

test("80. The title of a wave does not hide the warning about it", () => {
  const before = DH.UI.showAlert;
  try {
    for (const [lid, wave, word] of [["level_2", 6, "RECHTS UNTEN"], ["level_2", 3, "Feldweg"], ["field", 4, "SIRENEN"], ["level_1", 6, "HERDE"]]) {
      const st = newBattle(lid);
      let last = "";
      DH.UI.showAlert = (text) => { last = text; };
      st.waveIndex = wave - 1;
      st.laneBarriers.forEach((b) => { if (b.unlockWave < wave) b.status = "breached"; });
      Sim.startNextWave(st, false);
      assert.ok(last.includes(word), lid + " wave " + wave + ": " + last);
    }
  } finally { DH.UI.showAlert = before; }
});

test("81. The pause shows the side entrances and roof holes of the next wave", () => {
  const Parts = DH.ENGINE.SimParts;
  const farm = newBattle("level_2");
  farm.laneBarriers.forEach((b) => { b.status = "breached"; });
  farm.events.opened.push(2);
  farm.waveIndex = 7;
  assert.strictEqual(Parts.nextSidePaths(farm).length, 0); // not while the wave is running
  farm.waveIntermissionTimer = 10;
  assert.deepStrictEqual([...Parts.nextSidePaths(farm)].sort(), [1, 2]);
  const market = newBattle("market");
  market.waveIndex = 1;
  market.waveIntermissionTimer = 10;
  assert.deepStrictEqual([...Parts.nextHoles(market)], [0]);
});

test("82. No new way sneaks past the defence: it is long and leads past the towers", () => {
  const U = DH.UTIL;
  const near = (path, pad) => {
    for (let d = 0; d <= path.totalLength; d += 8) {
      const q = U.samplePath(path, d, 0);
      if (U.dist(q.x, q.y, pad.x, pad.y) < 130) return true;
    }
    return false;
  };
  for (const lid of DH.DATA.LEVEL_ORDER) {
    const st = newBattle(lid);
    st.paths.slice(1).forEach((path, i) => {
      const pads = st.pads.filter((p) => near(path, p));
      const shared = pads.filter((p) => near(st.paths[0], p));
      const name = lid + " path " + (i + 1);
      assert.ok(path.totalLength > 700, name + " is only " + path.totalLength + " long");
      assert.ok(pads.length >= 5, name + " passes only " + pads.length + " pads");
      assert.ok(shared.length >= 2, name + " shares only " + shared.length + " pads with the main road");
    });
  }
});

console.log("\nPassed " + passed + " tests.\n");
