"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert");

const gamePath = path.join(__dirname, "game.js");
const source = fs.readFileSync(gamePath, "utf8");

// Minimal browser/canvas stub to evaluate game.js in Node without modifying production code
const noop = () => {};
const mockCtx = {
  createLinearGradient: () => ({ addColorStop: noop }),
  fillRect: noop,
  strokeRect: noop,
  fillText: noop,
  beginPath: noop,
  moveTo: noop,
  lineTo: noop,
  arc: noop,
  stroke: noop,
  fill: noop,
  closePath: noop,
  save: noop,
  restore: noop,
  translate: noop,
  rotate: noop
};
const mockCanvas = {
  width: 960,
  height: 540,
  getContext: () => mockCtx,
  addEventListener: noop,
  getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 540 })
};

const sandbox = {
  document: { getElementById: () => mockCanvas },
  window: { addEventListener: noop },
  performance: { now: () => 0 },
  requestAnimationFrame: noop,
  Math,
  console
};

// Expose LEVELS from the IIFE for inspection
const instrumented = source
  .replace(
    "const LEVELS = [",
    "const LEVELS = globalThis.__LEVELS__ = ["
  )
  .replace(
    "  bindEvents();",
    "  globalThis.__TEST_API__ = { GAME_STATES, gameState, input, loadLevel, startGame, advanceLevel, selectLevel, loadMaxUnlockedLevel, saveMaxUnlockedLevel, loadBestCampaignTime, saveBestCampaignTime, togglePause, restartCurrentRun, restartCampaign, update, updateBallasts, updateAmbientEffects, activateSwitch, updateAstrolabeInteraction, getAstrolabeModalLayout, getLevelSelectCardRect, MENU_BUTTONS, getStarlightBeamState, getPlayerAnimState, handleInteractions, checkTriangulationComplete, audio };\n  bindEvents();"
  );

vm.runInNewContext(instrumented, sandbox);

const LEVELS = sandbox.globalThis ? sandbox.globalThis.__LEVELS__ : sandbox.__LEVELS__;
const api = sandbox.globalThis ? sandbox.globalThis.__TEST_API__ : sandbox.__TEST_API__;

assert(Array.isArray(LEVELS), "LEVELS must be an array");
assert.strictEqual(LEVELS.length, 10, `Expected 10 levels, got ${LEVELS.length}`);

for (let i = 0; i < LEVELS.length; i++) {
  const lvl = LEVELS[i];
  const label = `Level ${i + 1} (${lvl.name})`;

  // 1-2. Sequential IDs & required properties
  assert.strictEqual(lvl.id, i + 1, `${label}: expected id ${i + 1}, got ${lvl.id}`);
  assert(typeof lvl.name === "string" && lvl.name.length > 0, `${label}: missing name`);
  assert(typeof lvl.dawnSeconds === "number" && lvl.dawnSeconds > 0, `${label}: invalid dawnSeconds`);
  assert(typeof lvl.objective === "string" && lvl.objective.length > 0, `${label}: missing objective`);

  // 3. Valid spawn
  assert(lvl.spawn && typeof lvl.spawn.x === "number" && typeof lvl.spawn.y === "number", `${label}: invalid spawn`);
  assert(lvl.spawn.x >= 0 && lvl.spawn.x <= 932, `${label}: spawn.x out of bounds`);
  assert(lvl.spawn.y >= 0 && lvl.spawn.y <= 500, `${label}: spawn.y out of bounds`);

  // 4. Valid platforms
  assert(Array.isArray(lvl.platforms) && lvl.platforms.length > 0, `${label}: missing platforms`);
  for (const p of lvl.platforms) {
    assert(p.w > 0 && p.h > 0, `${label}: platform has non-positive size`);
    assert(p.x >= 0 && p.x + p.w <= 960, `${label}: platform x out of bounds`);
    assert(p.y >= 0 && p.y + p.h <= 540, `${label}: platform y out of bounds`);
  }

  // 5. Astrolabe & ring targets (1-4 rings supported by modal)
  assert(Array.isArray(lvl.astrolabeNodes) && lvl.astrolabeNodes.length === 1, `${label}: expected 1 astrolabeNode`);
  const astro = lvl.astrolabeNodes[0];
  assert(Array.isArray(astro.rings) && astro.rings.length >= 2 && astro.rings.length <= 4, `${label}: invalid ring count ${astro.rings.length}`);
  for (const r of astro.rings) {
    assert(typeof r.label === "string" && r.label.length > 0, `${label}: ring missing label`);
    assert(r.initialAngle >= 0 && r.initialAngle < 360, `${label}: ring initialAngle out of range`);
    assert(r.targetAngle >= 0 && r.targetAngle < 360, `${label}: ring targetAngle out of range`);
    assert.strictEqual(r.targetAngle % 15, 0, `${label}: ring targetAngle ${r.targetAngle} not on 15° grid`);
  }

  // 6. Valid mirror & switch references
  assert(Array.isArray(lvl.mirrorNodes), `${label}: mirrorNodes must be an array`);
  assert(Array.isArray(lvl.mirrorSwitches), `${label}: mirrorSwitches must be an array`);
  const mirrorIds = new Set(lvl.mirrorNodes.map((m) => m.id));
  assert.strictEqual(mirrorIds.size, lvl.mirrorNodes.length, `${label}: duplicate mirror id`);
  for (const m of lvl.mirrorNodes) {
    assert(m.angleDeg >= 0 && m.angleDeg < 360, `${label}: mirror angleDeg out of range`);
    assert(m.targetAngleDeg >= 0 && m.targetAngleDeg < 360, `${label}: mirror targetAngleDeg out of range`);
    assert.strictEqual((m.targetAngleDeg - m.angleDeg + 360) % 45, 0, `${label}: mirror ${m.id} target not reachable in 45° steps`);
  }
  for (const sw of lvl.mirrorSwitches) {
    assert(mirrorIds.has(sw.mirrorId), `${label}: switch ${sw.id} references unknown mirror ${sw.mirrorId}`);
  }

  // 7. Valid ballast hazard configurations & patrol ranges
  assert(Array.isArray(lvl.ballastZones), `${label}: ballastZones must be an array`);
  for (const b of lvl.ballastZones) {
    assert(b.w > 0 && b.h > 0 && b.speed > 0, `${label}: invalid ballast dimensions/speed`);
    assert(b.minX < b.maxX - b.w, `${label}: invalid ballast patrol range`);
    assert(b.x >= b.minX && b.x + b.w <= b.maxX, `${label}: ballast initial x outside patrol range`);
    assert(b.dir === 1 || b.dir === -1, `${label}: ballast dir must be 1 or -1`);
  }

  console.log(`PASS: ${label} — ${astro.rings.length} rings, ${lvl.mirrorNodes.length} mirrors, ${lvl.ballastZones.length} ballasts`);
}

console.log("\nALL 10 LEVELS VALIDATED SUCCESSFULLY.");

// --- Triangulation Regression Tests ---
const playedSounds = [];
const origPlay = api.audio.play.bind(api.audio);
api.audio.play = (name) => {
  playedSounds.push(name);
  origPlay(name);
};

function setupLevelForTest(levelIndex) {
  playedSounds.length = 0;
  api.loadLevel(levelIndex);
  api.gameState.mode = api.GAME_STATES.PLAYING;
}

// 1. Rings first, mirrors last (Level 3: index 2)
setupLevelForTest(2);
api.gameState.astrolabe.rings.forEach((r) => {
  r.angle = r.targetAngle;
});
// Align first mirror, leave second mirror one 45° step away
api.gameState.mirrors[0].angleDeg = api.gameState.mirrors[0].targetAngleDeg;
api.gameState.mirrors[1].angleDeg = (api.gameState.mirrors[1].targetAngleDeg - 45 + 360) % 360;
api.activateSwitch(LEVELS[2].mirrorSwitches[1]);
assert.strictEqual(
  api.gameState.mode,
  api.GAME_STATES.LEVEL_COMPLETE,
  "Rings-first then final mirror switch should transition to LEVEL_COMPLETE"
);
assert.strictEqual(
  playedSounds.filter((s) => s === "levelComplete").length,
  1,
  "levelComplete sound should play exactly once"
);
console.log("PASS: Triangulation (rings first, mirrors last -> LEVEL_COMPLETE)");

// 2. Mirrors first, rings last (Level 3: index 2)
setupLevelForTest(2);
api.gameState.mirrors.forEach((m) => {
  m.angleDeg = m.targetAngleDeg;
});
api.gameState.astrolabe.rings[0].angle = api.gameState.astrolabe.rings[0].targetAngle;
api.gameState.astrolabe.rings[1].angle = (api.gameState.astrolabe.rings[1].targetAngle - 15 + 360) % 360;
api.gameState.astrolabe.active = true;
api.gameState.astrolabe.selectedRing = 1;
api.input.rightPressed = true;
api.updateAstrolabeInteraction();
api.input.rightPressed = false;
assert.strictEqual(
  api.gameState.mode,
  api.GAME_STATES.LEVEL_COMPLETE,
  "Mirrors-first then final ring rotation should transition to LEVEL_COMPLETE"
);
assert.strictEqual(
  playedSounds.filter((s) => s === "levelComplete").length,
  1,
  "levelComplete sound should play exactly once"
);
console.log("PASS: Triangulation (mirrors first, rings last -> LEVEL_COMPLETE)");

// 3. Final campaign victory on Level 10 (index 9) - both orders
setupLevelForTest(9);
api.gameState.astrolabe.rings.forEach((r) => {
  r.angle = r.targetAngle;
});
api.gameState.mirrors.forEach((m, idx) => {
  m.angleDeg = idx < 3 ? m.targetAngleDeg : (m.targetAngleDeg - 45 + 360) % 360;
});
api.activateSwitch(LEVELS[9].mirrorSwitches[3]);
assert.strictEqual(
  api.gameState.mode,
  api.GAME_STATES.WON,
  "Level 10 rings-first then final mirror should transition to WON"
);
assert.strictEqual(api.gameState.levelIndex, 9, "Level index must remain 9 (no Level 11)");
assert.strictEqual(
  playedSounds.filter((s) => s === "win").length,
  1,
  "win sound should play exactly once"
);

setupLevelForTest(9);
api.gameState.mirrors.forEach((m) => {
  m.angleDeg = m.targetAngleDeg;
});
api.gameState.astrolabe.rings.forEach((r, idx) => {
  r.angle = idx < 3 ? r.targetAngle : (r.targetAngle - 15 + 360) % 360;
});
api.gameState.astrolabe.active = true;
api.gameState.astrolabe.selectedRing = 3;
api.input.rightPressed = true;
api.updateAstrolabeInteraction();
api.input.rightPressed = false;
assert.strictEqual(
  api.gameState.mode,
  api.GAME_STATES.WON,
  "Level 10 mirrors-first then final ring should transition to WON"
);
assert.strictEqual(api.gameState.levelIndex, 9, "Level index must remain 9 (no Level 11)");
console.log("PASS: Level 10 final victory in both orders -> WON");

// 4. Duplicate completion protection
const secondTrigger = api.checkTriangulationComplete();
assert.strictEqual(secondTrigger, false, "Duplicate checkTriangulationComplete() must return false");
assert.strictEqual(
  playedSounds.filter((s) => s === "win").length,
  1,
  "Duplicate completion check must not replay win sound"
);
console.log("PASS: Duplicate completion protection");

console.log("\nALL TRIANGULATION REGRESSION TESTS PASSED.");

// --- Test Group A: Restart Current Run ---
setupLevelForTest(1); // Level 2 (has rings, mirrors, ballasts)
const lvl2 = LEVELS[1];
api.gameState.player.x = 700;
api.gameState.player.y = 200;
api.gameState.player.vx = 150;
api.gameState.player.vy = -200;
api.gameState.player.invulnTimer = 0.9;
api.gameState.dawnRemaining = 12.5;
api.gameState.astrolabe.active = true;
api.gameState.astrolabe.selectedRing = 2;
api.gameState.astrolabe.rings.forEach((r) => {
  r.angle = r.targetAngle;
});
api.gameState.mirrors.forEach((m) => {
  m.angleDeg = m.targetAngleDeg;
});
api.gameState.ballasts[0].x = api.gameState.ballasts[0].minX + 5;
api.gameState.ballasts[0].dir = -1;

api.restartCurrentRun();

assert.strictEqual(api.gameState.mode, api.GAME_STATES.PLAYING, "Restart must return to PLAYING");
assert.strictEqual(api.gameState.levelIndex, 1, "Restart must preserve current levelIndex");
assert.strictEqual(api.gameState.player.x, lvl2.spawn.x, "Player x must reset to spawn");
assert.strictEqual(api.gameState.player.y, lvl2.spawn.y, "Player y must reset to spawn");
assert.strictEqual(api.gameState.player.vx, 0, "Player vx must reset to 0");
assert.strictEqual(api.gameState.player.vy, 0, "Player vy must reset to 0");
assert.strictEqual(api.gameState.player.invulnTimer, 0, "Player invulnTimer must reset to 0");
assert.strictEqual(api.gameState.dawnRemaining, lvl2.dawnSeconds, "Dawn timer must reset");
assert.strictEqual(api.gameState.astrolabe.active, false, "Astrolabe active must reset to false");
assert.strictEqual(api.gameState.astrolabe.selectedRing, 0, "Selected ring must reset to 0");
api.gameState.astrolabe.rings.forEach((r, idx) => {
  assert.strictEqual(r.angle, lvl2.astrolabeNodes[0].rings[idx].initialAngle, "Ring angle must reset");
});
api.gameState.mirrors.forEach((m, idx) => {
  assert.strictEqual(m.angleDeg, lvl2.mirrorNodes[idx].angleDeg, "Mirror angle must reset");
});
assert.strictEqual(api.gameState.ballasts[0].x, lvl2.ballastZones[0].x, "Ballast x must reset");
assert.strictEqual(api.gameState.ballasts[0].dir, lvl2.ballastZones[0].dir, "Ballast dir must reset");
console.log("PASS: Restart Current Run resets all state and preserves level");

// --- Test Group B: Dawn Countdown ---
setupLevelForTest(0);
const initialDawn = api.gameState.dawnRemaining;
api.update(0.04);
assert(api.gameState.dawnRemaining < initialDawn, "Dawn timer must decrease while PLAYING");

for (const nonPlayingMode of [
  api.GAME_STATES.MENU,
  api.GAME_STATES.LEVEL_COMPLETE,
  api.GAME_STATES.WON,
  api.GAME_STATES.LOST
]) {
  api.gameState.mode = nonPlayingMode;
  const before = api.gameState.dawnRemaining;
  api.update(0.05);
  assert.strictEqual(
    api.gameState.dawnRemaining,
    before,
    `Dawn timer must not decrease in ${nonPlayingMode}`
  );
}

// Cross zero deterministically
setupLevelForTest(0);
api.gameState.dawnRemaining = 0.02;
api.update(0.05);
assert.strictEqual(api.gameState.mode, api.GAME_STATES.LOST, "Crossing zero must transition to LOST");
assert.strictEqual(api.gameState.dawnRemaining, 0, "Dawn timer must clamp at 0");
assert.strictEqual(
  playedSounds.filter((s) => s === "lose").length,
  1,
  "lose sound must play exactly once"
);
api.update(0.05);
assert.strictEqual(
  playedSounds.filter((s) => s === "lose").length,
  1,
  "Further update calls must not replay lose sound"
);
console.log("PASS: Dawn Countdown & LOST transition");

console.log("\nALL RESTART & DAWN COUNTDOWN TESTS PASSED.");

// --- Test Group A: Ballast Patrol Movement ---
setupLevelForTest(1); // Level 2 has 3 ballasts
const b0 = api.gameState.ballasts[0];
const b1 = api.gameState.ballasts[1];
const startX0 = b0.x;
const startX1 = b1.x;
api.updateBallasts(0.1, LEVELS[1]);
assert(b0.x > startX0 && b0.dir === 1, "Ballast 0 should move right");
assert(b1.x < startX1 && b1.dir === -1, "Ballast 1 should move left independently");

// Reversal at maxX
b0.x = b0.maxX - b0.w - 1;
b0.dir = 1;
api.updateBallasts(0.1, LEVELS[1]);
assert.strictEqual(b0.x, b0.maxX - b0.w, "Ballast must clamp at maxX - w");
assert.strictEqual(b0.dir, -1, "Ballast must reverse to -1 at maxX");

// Reversal at minX
b0.x = b0.minX + 1;
b0.dir = -1;
api.updateBallasts(0.1, LEVELS[1]);
assert.strictEqual(b0.x, b0.minX, "Ballast must clamp at minX");
assert.strictEqual(b0.dir, 1, "Ballast must reverse to 1 at minX");
console.log("PASS: Ballast Patrol Movement & Boundary Reversal");

// --- Test Group B: Ballast Collision & Invulnerability ---
setupLevelForTest(1);
const colBallast = api.gameState.ballasts[0];
api.gameState.player.x = colBallast.x;
api.gameState.player.y = colBallast.y;
api.updateBallasts(0.01, LEVELS[1]);
assert.strictEqual(api.gameState.player.x, LEVELS[1].spawn.x, "Collision must respawn player x");
assert.strictEqual(api.gameState.player.y, LEVELS[1].spawn.y, "Collision must respawn player y");
assert(Math.abs(api.gameState.player.invulnTimer - 1.2) < 1e-6, "invulnTimer must be 1.2s");
assert.strictEqual(api.gameState.mode, api.GAME_STATES.PLAYING, "Collision must keep PLAYING");
assert.strictEqual(api.gameState.levelIndex, 1, "Collision must not change levelIndex");
assert.strictEqual(playedSounds.filter((s) => s === "ballastHit").length, 1, "ballastHit plays once");

// Overlap during invulnerability should not respawn
const overlapX = colBallast.x;
api.gameState.player.x = overlapX;
api.gameState.player.y = colBallast.y;
api.updateBallasts(0.05, LEVELS[1]);
assert.strictEqual(api.gameState.player.x, overlapX, "No respawn while invulnerable");
assert.strictEqual(playedSounds.filter((s) => s === "ballastHit").length, 1, "No extra ballastHit");

// Expire invulnerability (1.2s total) and collide again
for (let k = 0; k < 25; k++) {
  api.updateBallasts(0.05, LEVELS[1]);
}
assert.strictEqual(api.gameState.player.invulnTimer, 0, "invulnTimer must expire to 0");
api.gameState.player.x = colBallast.x;
api.gameState.player.y = colBallast.y;
api.updateBallasts(0.01, LEVELS[1]);
assert.strictEqual(api.gameState.player.x, LEVELS[1].spawn.x, "Collision triggers again after expiry");
assert.strictEqual(playedSounds.filter((s) => s === "ballastHit").length, 2, "ballastHit plays again");
console.log("PASS: Ballast Collision & Invulnerability");

// --- Test Group C: Ballast State Safety ---
setupLevelForTest(1);
for (const nonPlayingMode of [
  api.GAME_STATES.MENU,
  api.GAME_STATES.LEVEL_COMPLETE,
  api.GAME_STATES.WON,
  api.GAME_STATES.LOST
]) {
  api.gameState.mode = nonPlayingMode;
  const bx = api.gameState.ballasts[0].x;
  api.update(0.05);
  assert.strictEqual(api.gameState.ballasts[0].x, bx, `Ballasts must pause in ${nonPlayingMode}`);
}
console.log("PASS: Ballast State Safety");

console.log("\nALL BALLAST PATROL & COLLISION TESTS PASSED.");

// --- Pause System Regression Tests ---
setupLevelForTest(1); // Level 2
api.gameState.player.x = 220;
api.gameState.player.y = 350;
api.gameState.player.vx = 100;
const prePauseDawn = api.gameState.dawnRemaining;
const prePauseBallastX = api.gameState.ballasts[0].x;
const prePauseRingAngle = api.gameState.astrolabe.rings[0].angle;

// Pause via input.pausePressed (P / Escape)
api.input.pausePressed = true;
api.update(0.05);
assert.strictEqual(api.gameState.mode, api.GAME_STATES.PAUSED, "Must enter PAUSED state");
assert.strictEqual(api.gameState.dawnRemaining, prePauseDawn, "Dawn timer must freeze when paused");
assert.strictEqual(api.gameState.ballasts[0].x, prePauseBallastX, "Ballasts must freeze when paused");
assert.strictEqual(api.gameState.player.x, 220, "Player x must freeze when paused");

// Further updates while paused must keep everything frozen
api.input.left = true;
api.input.interactPressed = true;
api.update(0.05);
api.input.left = false;
assert.strictEqual(api.gameState.dawnRemaining, prePauseDawn, "Dawn timer stays frozen");
assert.strictEqual(api.gameState.ballasts[0].x, prePauseBallastX, "Ballasts stay frozen");
assert.strictEqual(api.gameState.player.x, 220, "Player stays frozen");
assert.strictEqual(api.gameState.astrolabe.rings[0].angle, prePauseRingAngle, "Puzzle state preserved");

// Resume via togglePause
api.input.pausePressed = true;
api.update(0.05);
assert.strictEqual(api.gameState.mode, api.GAME_STATES.PLAYING, "Must resume to PLAYING");

// Restart from PAUSED resets current level
api.input.pausePressed = true;
api.update(0.01);
assert.strictEqual(api.gameState.mode, api.GAME_STATES.PAUSED, "Should be PAUSED before restart");
api.input.restartPressed = true;
api.update(0.01);
assert.strictEqual(api.gameState.mode, api.GAME_STATES.PLAYING, "Restart from PAUSED returns to PLAYING");
assert.strictEqual(api.gameState.levelIndex, 1, "Restart from PAUSED preserves levelIndex");
assert.strictEqual(api.gameState.player.x, LEVELS[1].spawn.x, "Restart from PAUSED resets player x");

// Cannot pause from non-playing states
for (const nonPlay of [
  api.GAME_STATES.MENU,
  api.GAME_STATES.LEVEL_COMPLETE,
  api.GAME_STATES.WON,
  api.GAME_STATES.LOST
]) {
  api.gameState.mode = nonPlay;
  api.togglePause();
  assert.strictEqual(api.gameState.mode, nonPlay, `Cannot pause from ${nonPlay}`);
}
console.log("PASS: Pause System Regression Tests");

console.log("\nALL PAUSE SYSTEM TESTS PASSED.");

// --- Full Campaign Restart Regression Tests ---
setupLevelForTest(9); // Level 10
api.gameState.mode = api.GAME_STATES.WON;
api.gameState.player.x = 600;
api.gameState.player.invulnTimer = 0.8;
api.gameState.dawnRemaining = 5;
api.gameState.astrolabe.triangulated = true;
api.gameState.statusMessage = "Victory!";
api.gameState.statusTimer = 2.0;

// Shift+R (campaignRestartPressed) from WON -> Level 1 PLAYING
api.input.campaignRestartPressed = true;
api.update(0);
assert.strictEqual(api.gameState.mode, api.GAME_STATES.PLAYING, "Shift+R from WON enters PLAYING");
assert.strictEqual(api.gameState.levelIndex, 0, "Shift+R resets to Level 1 (index 0)");
assert.strictEqual(api.gameState.player.x, LEVELS[0].spawn.x, "Player x resets to Level 1 spawn");
assert.strictEqual(api.gameState.player.invulnTimer, 0, "invulnTimer resets to 0");
assert.strictEqual(api.gameState.dawnRemaining, LEVELS[0].dawnSeconds, "Dawn resets to Level 1");
assert.strictEqual(api.gameState.astrolabe.triangulated, false, "triangulated flag clears");
assert.strictEqual(api.gameState.statusMessage, "", "statusMessage clears");
assert.strictEqual(api.gameState.statusTimer, 0, "statusTimer clears");

// Shift+R from PAUSED on Level 5 -> Level 1 PLAYING
setupLevelForTest(4);
api.gameState.mode = api.GAME_STATES.PAUSED;
api.input.campaignRestartPressed = true;
api.update(0.01);
assert.strictEqual(api.gameState.mode, api.GAME_STATES.PLAYING, "Shift+R from PAUSED enters PLAYING");
assert.strictEqual(api.gameState.levelIndex, 0, "Shift+R from PAUSED resets to Level 1");

// Enter on WON -> fresh campaign from Level 1
setupLevelForTest(9);
api.gameState.mode = api.GAME_STATES.WON;
api.restartCampaign();
assert.strictEqual(api.gameState.mode, api.GAME_STATES.PLAYING, "Enter on WON starts PLAYING");
assert.strictEqual(api.gameState.levelIndex, 0, "Enter on WON starts at Level 1");
console.log("PASS: Full Campaign Restart Regression Tests");

console.log("\nALL FULL CAMPAIGN RESTART TESTS PASSED.");

// --- Level Select & Unlock Progression Regression Tests ---
// 1. Initial unlock state (storage unavailable in Node sandbox -> defaults to 1)
assert.strictEqual(api.loadMaxUnlockedLevel(), 1, "Initial maxUnlockedLevel must default to 1");
api.gameState.maxUnlockedLevel = 1;
assert.strictEqual(api.selectLevel(1), false, "Locked Level 2 must be rejected initially");
assert.strictEqual(api.selectLevel(-1), false, "Negative level index must be rejected");
assert.strictEqual(api.selectLevel(10), false, "Out-of-bounds level index must be rejected");

// 2. Sequential unlock progression (completing Level 1 unlocks Level 2)
api.gameState.maxUnlockedLevel = 1;
setupLevelForTest(0);
api.gameState.astrolabe.rings.forEach((r) => {
  r.angle = r.targetAngle;
});
api.gameState.mirrors.forEach((m) => {
  m.angleDeg = m.targetAngleDeg;
});
api.checkTriangulationComplete();
assert.strictEqual(api.gameState.maxUnlockedLevel, 2, "Completing Level 1 unlocks Level 2");

// 3. Unlocked level selection initializes level state
assert.strictEqual(api.selectLevel(1), true, "Unlocked Level 2 must be selectable");
assert.strictEqual(api.gameState.mode, api.GAME_STATES.PLAYING, "selectLevel enters PLAYING");
assert.strictEqual(api.gameState.levelIndex, 1, "selectLevel loads Level 2");
assert.strictEqual(api.gameState.dawnRemaining, LEVELS[1].dawnSeconds, "selectLevel resets timer");
assert.strictEqual(api.gameState.ballasts.length, LEVELS[1].ballastZones.length, "selectLevel loads ballasts");

// 4. Current-level restart & full campaign restart preserve unlock progress
api.restartCurrentRun();
assert.strictEqual(api.gameState.maxUnlockedLevel, 2, "restartCurrentRun preserves maxUnlockedLevel");
api.restartCampaign();
assert.strictEqual(api.gameState.maxUnlockedLevel, 2, "restartCampaign preserves maxUnlockedLevel");

// 5. Level 10 completion unlocks full campaign
setupLevelForTest(9);
api.gameState.astrolabe.rings.forEach((r) => {
  r.angle = r.targetAngle;
});
api.gameState.mirrors.forEach((m) => {
  m.angleDeg = m.targetAngleDeg;
});
api.checkTriangulationComplete();
assert.strictEqual(api.gameState.maxUnlockedLevel, 10, "Level 10 completion unlocks all 10 levels");
assert.strictEqual(api.selectLevel(9), true, "Level 10 is selectable once unlocked");
console.log("PASS: Level Select & Unlock Progression Regression Tests");

console.log("\nALL LEVEL SELECT TESTS PASSED.");

// --- Astrolabe Mouse Interaction Regression Tests ---
setupLevelForTest(6); // Level 7 (4 rings)
api.gameState.astrolabe.active = true;
api.gameState.astrolabe.selectedRing = 0;
const astroLayout = api.getAstrolabeModalLayout();

// 1. Clicking ring row 2 selects index 2
api.input.mouse.x = astroLayout.ringRects[2].x + 10;
api.input.mouse.y = astroLayout.ringRects[2].y + 10;
api.input.mouse.clicked = true;
api.handleInteractions(LEVELS[6]);
assert.strictEqual(api.gameState.astrolabe.selectedRing, 2, "Clicking ring row 2 selects index 2");
assert.strictEqual(api.input.mouse.clicked, false, "Modal must consume mouse click");

// 2. Clicking +15° rotates selected ring by +15°
const beforePlus = api.gameState.astrolabe.rings[2].angle;
api.input.mouse.x = astroLayout.plusBtn.x + 10;
api.input.mouse.y = astroLayout.plusBtn.y + 10;
api.input.mouse.clicked = true;
api.handleInteractions(LEVELS[6]);
assert.strictEqual(
  api.gameState.astrolabe.rings[2].angle,
  (beforePlus + 15) % 360,
  "Plus button rotates selected ring by +15°"
);

// 3. Clicking -15° wraps 0° -> 345°
api.gameState.astrolabe.selectedRing = 0;
api.gameState.astrolabe.rings[0].angle = 0;
api.input.mouse.x = astroLayout.minusBtn.x + 10;
api.input.mouse.y = astroLayout.minusBtn.y + 10;
api.input.mouse.clicked = true;
api.handleInteractions(LEVELS[6]);
assert.strictEqual(
  api.gameState.astrolabe.rings[0].angle,
  345,
  "Minus button wraps 0° to 345°"
);
console.log("PASS: Astrolabe Mouse Interaction Regression Tests");

console.log("\nALL ASTROLABE MOUSE TESTS PASSED.");

// --- Celestial Starlight Beam Regression Tests ---
setupLevelForTest(9); // Level 10 (4 mirrors)
let beam = api.getStarlightBeamState(LEVELS[9]);
assert.strictEqual(beam.segments.length, 0, "Misaligned mirrors produce 0 beam segments");
assert.strictEqual(beam.complete, false, "Beam must not be complete when misaligned");

// Align first 2 mirrors -> 2 segments, not complete
api.gameState.mirrors[0].angleDeg = api.gameState.mirrors[0].targetAngleDeg;
api.gameState.mirrors[1].angleDeg = api.gameState.mirrors[1].targetAngleDeg;
beam = api.getStarlightBeamState(LEVELS[9]);
assert.strictEqual(beam.segments.length, 2, "2 aligned mirrors produce 2 beam segments");
assert.strictEqual(beam.complete, false, "Partial alignment is not complete");

// Align all 4 mirrors -> 5 segments (sky->m1->m2->m3->m4->astrolabe), complete
api.gameState.mirrors.forEach((m) => {
  m.angleDeg = m.targetAngleDeg;
});
beam = api.getStarlightBeamState(LEVELS[9]);
assert.strictEqual(beam.segments.length, 5, "4 aligned mirrors produce 5 segments to astrolabe");
assert.strictEqual(beam.complete, true, "All aligned mirrors complete the beam path");

// Restart resets beam segments
api.restartCurrentRun();
beam = api.getStarlightBeamState(LEVELS[9]);
assert.strictEqual(beam.segments.length, 0, "Restart resets beam segments");
console.log("PASS: Celestial Starlight Beam Regression Tests");

console.log("\nALL CELESTIAL STARLIGHT BEAM TESTS PASSED.");

// --- Player Animation State Regression Tests ---
setupLevelForTest(0);
const p = api.gameState.player;
p.onGround = true;
p.vx = 0;
p.landTimer = 0;
assert.strictEqual(api.getPlayerAnimState(p), "idle", "Grounded stationary player is idle");

p.vx = 280;
assert.strictEqual(api.getPlayerAnimState(p), "walk", "Grounded moving player is walk");

p.onGround = false;
p.vy = -300;
assert.strictEqual(api.getPlayerAnimState(p), "jump", "Airborne rising player is jump");

p.vy = 200;
assert.strictEqual(api.getPlayerAnimState(p), "fall", "Airborne descending player is fall");

p.onGround = true;
p.landTimer = 0.12;
assert.strictEqual(api.getPlayerAnimState(p), "land", "Recently landed player is land");
console.log("PASS: Player Animation State Regression Tests");

console.log("\nALL PLAYER ANIMATION TESTS PASSED.");

// --- Ambient Particles & Rigging Regression Tests ---
assert.strictEqual(api.gameState.ambientParticles.length, 22, "Deterministic 22 ambient particles");
setupLevelForTest(0);
const pt0 = api.gameState.ambientParticles[0];
const startPtY = pt0.y;
const startAmbTime = api.gameState.ambientTime;
api.update(0.05);
assert(api.gameState.ambientTime > startAmbTime, "ambientTime advances while PLAYING");
assert.notStrictEqual(pt0.y, startPtY, "Ambient particle moves while PLAYING");
assert(pt0.x >= -4 && pt0.x <= 964 && pt0.y >= -4 && pt0.y <= 544, "Particle stays within bounds");

// Freeze when PAUSED
api.gameState.mode = api.GAME_STATES.PAUSED;
const pausedPtY = pt0.y;
const pausedAmbTime = api.gameState.ambientTime;
api.update(0.05);
assert.strictEqual(api.gameState.ambientTime, pausedAmbTime, "ambientTime freezes when PAUSED");
assert.strictEqual(pt0.y, pausedPtY, "Ambient particles freeze when PAUSED");
console.log("PASS: Ambient Particles & Rigging Regression Tests");

console.log("\nALL AMBIENT PARTICLE TESTS PASSED.");

// --- Audio Variety & Mute Regression Tests ---
setupLevelForTest(0);
api.togglePause();
assert.strictEqual(playedSounds[playedSounds.length - 1], "pause", "togglePause plays pause sound");
api.togglePause();
assert.strictEqual(playedSounds[playedSounds.length - 1], "resume", "togglePause plays resume sound");
api.gameState.maxUnlockedLevel = 2;
api.selectLevel(1);
assert.strictEqual(playedSounds[playedSounds.length - 1], "uiSelect", "selectLevel plays uiSelect sound");

// Mute suppresses playTone
let toneCalls = 0;
const origPlayTone = api.audio.playTone.bind(api.audio);
api.audio.playTone = (...args) => {
  toneCalls++;
  origPlayTone(...args);
};
api.audio.muted = true;
origPlay("jump");
assert.strictEqual(toneCalls, 0, "Muted audio must not call playTone");
api.audio.muted = false;
console.log("PASS: Audio Variety & Mute Regression Tests");

console.log("\nALL AUDIO VARIETY TESTS PASSED.");

// --- Campaign Run Statistics & Results Regression Tests ---
assert.strictEqual(api.loadBestCampaignTime(), null, "Unavailable storage returns null bestTime");
api.restartCampaign();
assert.strictEqual(api.gameState.stats.totalTime, 0, "Campaign restart resets totalTime");
assert.strictEqual(api.gameState.stats.totalDeaths, 0, "Campaign restart resets totalDeaths");
assert.strictEqual(api.gameState.stats.levelsCompleted, 0, "Campaign restart resets levelsCompleted");

// Timer accumulates while PLAYING and freezes while PAUSED
api.update(0.05);
assert(Math.abs(api.gameState.stats.totalTime - 0.05) < 1e-6, "totalTime accumulates while PLAYING");
assert(Math.abs(api.gameState.stats.levelTime - 0.05) < 1e-6, "levelTime accumulates while PLAYING");
api.togglePause();
api.update(0.05);
assert(Math.abs(api.gameState.stats.totalTime - 0.05) < 1e-6, "totalTime freezes while PAUSED");
api.togglePause();

// Death counting via ballast collision
api.loadLevel(1);
api.gameState.mode = api.GAME_STATES.PLAYING;
api.gameState.player.x = api.gameState.ballasts[0].x;
api.gameState.player.y = api.gameState.ballasts[0].y;
api.updateBallasts(0.01, LEVELS[1]);
assert.strictEqual(api.gameState.stats.totalDeaths, 1, "Ballast hit increments totalDeaths");
assert.strictEqual(api.gameState.stats.levelDeaths, 1, "Ballast hit increments levelDeaths");

// Current-level restart preserves totalDeaths and totalTime
const preRestartTotalDeaths = api.gameState.stats.totalDeaths;
api.restartCurrentRun();
assert.strictEqual(api.gameState.stats.totalDeaths, preRestartTotalDeaths, "restartCurrentRun preserves totalDeaths");
assert.strictEqual(api.gameState.stats.levelDeaths, 0, "restartCurrentRun resets levelDeaths");

// Exactly-once level completion recording & bestTime update on Level 10
api.loadLevel(9);
api.gameState.mode = api.GAME_STATES.PLAYING;
api.gameState.astrolabe.rings.forEach((r) => {
  r.angle = r.targetAngle;
});
api.gameState.mirrors.forEach((m) => {
  m.angleDeg = m.targetAngleDeg;
});
api.checkTriangulationComplete();
assert.strictEqual(api.gameState.stats.levelsCompleted, 1, "levelsCompleted increments once");
assert.strictEqual(api.checkTriangulationComplete(), false, "Duplicate completion does not re-record");
assert.strictEqual(api.gameState.stats.levelsCompleted, 1, "levelsCompleted stays 1");
assert(api.gameState.stats.bestTime !== null, "bestTime updates on Level 10 completion");
console.log("PASS: Campaign Run Statistics & Results Regression Tests");

console.log("\nALL CAMPAIGN STATS TESTS PASSED.");

// --- Replay Statistics Isolation Regression Tests ---
api.restartCampaign();
assert.strictEqual(api.gameState.stats.isReplay, false, "Fresh campaign has isReplay = false");
api.update(0.05);
api.gameState.astrolabe.rings.forEach((r) => {
  r.angle = r.targetAngle;
});
api.gameState.mirrors.forEach((m) => {
  m.angleDeg = m.targetAngleDeg;
});
api.checkTriangulationComplete();
const origL1Record = { ...api.gameState.stats.perLevel[0] };
const origTotalTime = api.gameState.stats.totalTime;
const origCompleted = api.gameState.stats.levelsCompleted;

// Unlock all 10 levels and select Level 10 as a replay
api.gameState.maxUnlockedLevel = 10;
api.gameState.stats.bestTime = 120;
assert.strictEqual(api.selectLevel(9), true, "Selecting Level 10 succeeds");
assert.strictEqual(api.gameState.stats.isReplay, true, "selectLevel sets isReplay = true");

// Replay time and deaths must not alter genuine campaign totals
api.update(0.05);
api.gameState.player.x = api.gameState.ballasts[0].x;
api.gameState.player.y = api.gameState.ballasts[0].y;
api.updateBallasts(0.01, LEVELS[9]);
assert.strictEqual(api.gameState.stats.totalTime, origTotalTime, "Replay time does not alter totalTime");
assert.strictEqual(api.gameState.stats.totalDeaths, 0, "Replay deaths do not alter totalDeaths");

// Completing replayed Level 10 must not increment levelsCompleted or overwrite bestTime
api.gameState.astrolabe.rings.forEach((r) => {
  r.angle = r.targetAngle;
});
api.gameState.mirrors.forEach((m) => {
  m.angleDeg = m.targetAngleDeg;
});
api.checkTriangulationComplete();
assert.strictEqual(api.gameState.stats.levelsCompleted, origCompleted, "Replay does not increment levelsCompleted");
assert.strictEqual(api.gameState.stats.bestTime, 120, "Replay Level 10 does not overwrite bestTime");

// Replaying Level 1 must not overwrite perLevel[0]
api.selectLevel(0);
api.update(0.05);
api.gameState.astrolabe.rings.forEach((r) => {
  r.angle = r.targetAngle;
});
api.gameState.mirrors.forEach((m) => {
  m.angleDeg = m.targetAngleDeg;
});
api.checkTriangulationComplete();
assert.strictEqual(api.gameState.stats.perLevel[0].time, origL1Record.time, "Replay does not overwrite perLevel[0]");

// Starting a fresh campaign after replay resets isReplay to false
api.restartCampaign();
assert.strictEqual(api.gameState.stats.isReplay, false, "restartCampaign resets isReplay to false");
console.log("PASS: Replay Statistics Isolation Regression Tests");

console.log("\nALL REPLAY ISOLATION TESTS PASSED.");

// 1. Start Game After Replay
api.gameState.maxUnlockedLevel = 5;
api.selectLevel(3);
assert.strictEqual(api.gameState.stats.isReplay, true, "selectLevel sets isReplay");
api.startGame();
assert.strictEqual(api.gameState.stats.isReplay, false, "startGame resets isReplay to false");
assert.strictEqual(api.gameState.stats.totalTime, 0, "startGame resets totalTime");
assert.strictEqual(api.gameState.stats.levelsCompleted, 0, "startGame resets levelsCompleted");
assert.strictEqual(api.gameState.maxUnlockedLevel, 5, "startGame preserves maxUnlockedLevel");
console.log("PASS: Start Game After Replay");

// 2. Complete Sequential Campaign (Level 1 -> Level 10)
api.startGame();
for (let i = 0; i < 10; i++) {
  assert.strictEqual(api.gameState.levelIndex, i, `Expected levelIndex ${i}`);
  api.update(0.05);
  api.gameState.astrolabe.rings.forEach((r) => {
    r.angle = r.targetAngle;
  });
  api.gameState.mirrors.forEach((m) => {
    m.angleDeg = m.targetAngleDeg;
  });
  assert.strictEqual(api.checkTriangulationComplete(), true, `Level ${i + 1} completes`);
  if (i < 9) {
    assert.strictEqual(api.gameState.mode, api.GAME_STATES.LEVEL_COMPLETE, `Level ${i + 1} -> LEVEL_COMPLETE`);
    api.advanceLevel();
  } else {
    assert.strictEqual(api.gameState.mode, api.GAME_STATES.WON, "Level 10 -> WON");
  }
}
assert.strictEqual(api.gameState.stats.levelsCompleted, 10, "All 10 levels recorded");
assert.strictEqual(Object.keys(api.gameState.stats.perLevel).length, 10, "All 10 perLevel entries populated");
assert(Math.abs(api.gameState.stats.totalTime - 0.5) < 1e-6, "totalTime accumulated across 10 levels");
console.log("PASS: Complete Sequential Campaign (Levels 1–10)");

// 3. Slower Run Does Not Replace Best
api.startGame();
api.gameState.stats.bestTime = 10.0;
api.loadLevel(9);
api.gameState.mode = api.GAME_STATES.PLAYING;
api.gameState.stats.totalTime = 25.0;
api.gameState.astrolabe.rings.forEach((r) => {
  r.angle = r.targetAngle;
});
api.gameState.mirrors.forEach((m) => {
  m.angleDeg = m.targetAngleDeg;
});
api.checkTriangulationComplete();
assert.strictEqual(api.gameState.stats.bestTime, 10.0, "Slower run must not replace bestTime");
console.log("PASS: Slower Run Does Not Replace Best");

// 4. Equal-Time Run Does Not Replace Best
api.startGame();
api.gameState.stats.bestTime = 10.0;
api.loadLevel(9);
api.gameState.mode = api.GAME_STATES.PLAYING;
api.gameState.stats.totalTime = 10.0;
api.gameState.astrolabe.rings.forEach((r) => {
  r.angle = r.targetAngle;
});
api.gameState.mirrors.forEach((m) => {
  m.angleDeg = m.targetAngleDeg;
});
api.checkTriangulationComplete();
assert.strictEqual(api.gameState.stats.bestTime, 10.0, "Equal-time run must not replace bestTime");
console.log("PASS: Equal-Time Run Does Not Replace Best");

console.log("\nALL ADDITIONAL REGRESSION TESTS PASSED.");

// 5. Level Select 2x5 Grid Non-Overlap Layout Test
const rects = [];
for (let i = 0; i < 10; i++) {
  rects.push(api.getLevelSelectCardRect(i));
}
rects.push(api.MENU_BUTTONS.back);
for (let a = 0; a < rects.length; a++) {
  for (let b = a + 1; b < rects.length; b++) {
    const r1 = rects[a];
    const r2 = rects[b];
    const overlap =
      r1.x < r2.x + r2.w &&
      r1.x + r1.w > r2.x &&
      r1.y < r2.y + r2.h &&
      r1.y + r1.h > r2.y;
    assert.strictEqual(overlap, false, `Level Select rect ${a} and ${b} must not overlap`);
  }
}
console.log("PASS: Level Select 2x5 Grid Non-Overlap Layout");

// 6. Main Menu Button vs Overlay Card Non-Overlap Test
const overlayBottom = (540 - 220) / 2 + 220; // 380
assert(
  api.MENU_BUTTONS.levelSelect.y > overlayBottom,
  `Level Select button (y=${api.MENU_BUTTONS.levelSelect.y}) must sit below menu card (bottom=${overlayBottom})`
);
console.log("PASS: Main Menu Button Non-Overlap");
