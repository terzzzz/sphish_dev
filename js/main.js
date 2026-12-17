// File: js/main.js
// Summary: App entry point, 3v3 setup/drag controller, systematic default species image paths,
//          empty-speciesDB safety guard, HP-first match finish, and main animation loop.

import { loadAllAnimals, ATTACK_DB, DEFENSE_DB, INSTINCT_DB } from '../card/manifest.js';
import {
  updateBowlGeometry, getBowlHalfWidthAtY, getWaterSurfaceY,
  drawBowlBack, drawBowlFrontGlass, clampToLeftHalf, clampToRightHalf,
  drawPlacementOverlay, drawVisionArea
} from './engine/fish_bowl.js';
import {
  updateSimulation, spawnEffect, canSpawnOnTeam, getTeamTotalHp,
  MAX_SPHISH_PER_TEAM, DRY_REGULATION_SEC, SUDDEN_DEATH_SEC
} from './engine/combat.js';
import { SphishRenderer } from './engine/renderer.js';
import { initUI, updateHUD, addLog } from './engine/ui/hud.js';

const SPHISH_SCALE = 1.10;

const canvas = document.getElementById('bowlCanvas');
const ctx = canvas.getContext('2d');
const wrapper = document.getElementById('canvasWrapper');
const renderer = new SphishRenderer();

let speciesDB = [];
let uiApi = null;

const state = {
  width: 600,
  height: 620,
  bowl: { cx: 300, cy: 316, R: 270, topY: 120, bottomY: 540, floorHalfW: 145 },
  drainDuration: 60,
  elapsed: 0,
  waterLevel: 1.0,
  phase: 'SETUP',
  finaleTimer: SUDDEN_DEATH_SEC,
  speedMult: 1,
  paused: false,
  equipCardsEnabled: false, // Locked OFF during animal/instinct balance phase
  creatures: [],
  projectiles: [],
  effects: [],
  bubbles: [],
  tapSpots: [],
  nextId: 1,
  selectedTeam: 'A',
  selectedFishId: null,
  selectedColor: null
};

function defaultSpeciesImgPath(raw) {
  const folder = (raw.animal || raw.category || 'unknown').toLowerCase();
  const safeName = (raw.name || raw.id || 'unknown')
    .replace(/\s*\([^)]*\)/g, '') // remove "(Wild)" / "(Domestic)"
    .replace(/['’]/g, '')          // remove apostrophes (Brandt's -> Brandts)
    .replace(/[-\s]+/g, '_')       // spaces & hyphens -> underscores
    .trim();
  return `card/animal/base/${folder}/img/${safeName}.jpeg`;
}

function normalizeSpecies(raw) {
  return {
    id: raw.id,
    animal: raw.animal || raw.category || 'Unknown',
    name: raw.name,
    defaultColor: raw.defaultColor || '#65a30d',
    major: raw.major || raw.majorDesc || '',
    minor: raw.minor || raw.minorDesc || '',
    leak: raw.leak || '',
    speed: raw.speed ?? raw.stats?.speed ?? 60,
    turnRate: raw.turnRate ?? (raw.stats?.turnMult ? 2.0 * raw.stats.turnMult : 2.0),
    radius: raw.radius ?? raw.stats?.radius ?? 26,
    biteRange: raw.biteRange ?? Math.round(38 * (raw.stats?.rangeMult || 1)),
    biteDmg: raw.biteDmg ?? 38,
    biteCd: raw.biteCd ?? 1.5,
    ...raw,
    img: raw.img || defaultSpeciesImgPath(raw)
  };
}

function createSphish({ team, speciesId, instinctId = 'natural', attackId, defenseId, color, x, y }) {
  if (!speciesDB.length) return null;
  if (!canSpawnOnTeam(state, team)) {
    addLog(`⚠️ Team ${team} is already at the ${MAX_SPHISH_PER_TEAM}-Sphish cap.`, 'text-amber-600');
    return null;
  }

  const sp = speciesDB.find(s => s.id === speciesId) || speciesDB[0];
  const inst = INSTINCT_DB.find(i => i.id === instinctId && instinctId !== 'natural')
    || INSTINCT_DB.find(i => i.id === (sp.animal || '').toLowerCase())
    || INSTINCT_DB[0];
  const atk = ATTACK_DB.find(a => a.id === attackId) || ATTACK_DB[0];
  const def = DEFENSE_DB.find(d => d.id === defenseId) || DEFENSE_DB[0];

  const surfY = getWaterSurfaceY(state);
  const spawnY = y !== undefined ? y : (surfY + 34 + Math.random() * Math.max(20, state.bowl.bottomY - surfY - 68));
  const halfW = Math.max(20, getBowlHalfWidthAtY(state.bowl, spawnY) - 38);
  const spawnX = x !== undefined ? x : (state.bowl.cx + (Math.random() - 0.5) * halfW * 1.6);

  const baseRadius = sp.radius * SPHISH_SCALE;
  const baseHp = sp.baseHp || 500;

  const c = {
    id: state.nextId++,
    team,
    species: sp,
    instinct: inst,
    attack: atk,
    defense: def,
    color: color || sp.defaultColor,
    x: spawnX,
    y: spawnY,
    vx: 0,
    vy: 0,
    angle: team === 'A' ? 0 : Math.PI,
    radius: baseRadius,
    baseRadius,
    hp: baseHp,
    maxHp: baseHp,
    atkCd: 0.4 + Math.random() * 0.6,
    statusTag: '',
    idleTime: sp.camo ? 10 : 0,
    stealthed: !!sp.camo,
    puffedTimer: 0,
    puffCd: 0,
    quillCd: 0,
    frozenTimer: 0,
    stunTimer: 0,
    scrambleTimer: 0,
    burnTimer: 0,
    venomTimer: 0,
    venomDps: 9,
    slowTimer: 0,
    chargeMeter: 0,
    frenzyActive: false,
    packBoost: false,
    evadeCd: 0,
    backoffTimer: 0,
    provokedTimer: 0,
    slitherPhase: Math.random() * Math.PI * 2,
    recoveryTimer: 0,
    grudgeId: null,
    hitFlash: 0,
    swingAnim: 0,
    wanderAngle: Math.random() * Math.PI * 2,
    wanderTimer: 1 + Math.random() * 2
  };
  state.creatures.push(c);
  return c;
}

function updateSphishConfig(fish, cfg) {
  if (!fish) return;
  const sp = speciesDB.find(s => s.id === cfg.speciesId) || fish.species;
  const inst = INSTINCT_DB.find(i => i.id === cfg.instinctId && cfg.instinctId !== 'natural')
    || INSTINCT_DB.find(i => i.id === (sp.animal || '').toLowerCase())
    || fish.instinct;
  const atk = ATTACK_DB.find(a => a.id === cfg.attackId) || fish.attack;
  const def = DEFENSE_DB.find(d => d.id === cfg.defenseId) || fish.defense;

  fish.species = sp;
  fish.instinct = inst;
  fish.attack = atk;
  fish.defense = def;
  fish.color = cfg.color || sp.defaultColor;
  fish.baseRadius = sp.radius * SPHISH_SCALE;
  fish.radius = fish.baseRadius;
  fish.maxHp = sp.baseHp || 500;
  fish.hp = fish.maxHp;

  const clampFn = fish.team === 'B' ? clampToRightHalf : clampToLeftHalf;
  const clamped = clampFn(state, fish.x, fish.y, fish.radius);
  fish.x = clamped.x;
  fish.y = clamped.y;
}

function spawnTapBubbles(x, y) {
  const surfY = getWaterSurfaceY(state);
  const clampedY = Math.max(surfY + 8, Math.min(state.bowl.bottomY - 10, y));
  state.tapSpots.push({ x, y: clampedY, timer: 4.5 });
  for (let i = 0; i < 10; i++) {
    state.bubbles.push({
      x: x + (Math.random() - 0.5) * 26,
      y: clampedY + (Math.random() - 0.5) * 18,
      r: 2.5 + Math.random() * 4.5,
      vy: -(32 + Math.random() * 45),
      vx: (Math.random() - 0.5) * 18,
      life: 2.2
    });
  }
  spawnEffect(state, 'ring', x, clampedY, { color: '#38bdf8', radius: 34, life: 0.4 });
  addLog('🫧 Glass tapped! Curious Sphish are drawn to the bubbles.', 'text-cyan-600');
}

function resetBowl(phase = 'DRAINING') {
  state.elapsed = 0;
  state.waterLevel = 1.0;
  state.phase = phase;
  state.finaleTimer = SUDDEN_DEATH_SEC;
  state.equipCardsEnabled = false;
  state.creatures = [];
  state.projectiles = [];
  state.effects = [];
  state.bubbles = [];
  state.tapSpots = [];
  state.selectedFishId = null;
  state.paused = false;
  document.getElementById('btnPause').textContent = '⏸ Pause';
  document.getElementById('winnerOverlay').classList.add('hidden');
  document.getElementById('eventLog').innerHTML = '';
}

function enterSetupMode() {
  resetBowl('SETUP');
  addLog(`🎯 Setup Mode: Build up to ${MAX_SPHISH_PER_TEAM} Blue (Left) & ${MAX_SPHISH_PER_TEAM} Red (Right) Sphish (500 HP each). Drag to position; click any fish to edit!`, 'text-sky-700 font-semibold');
}

function createSetupFish(team, { speciesId, instinctId, attackId, defenseId, color }) {
  if (!speciesDB.length) {
    addLog('⚠️ Species data failed to load — check Console for missing .js files.', 'text-rose-600');
    return null;
  }
  const list = state.creatures.filter(c => c.team === team);
  if (list.length >= MAX_SPHISH_PER_TEAM) return null;

  const slotIndex = list.length;
  const { cx, cy, R } = state.bowl;
  const sign = team === 'B' ? 1 : -1;
  const defaultOffsets = [
    { x: cx + sign * R * 0.46, y: cy - R * 0.24 },
    { x: cx + sign * R * 0.32, y: cy + R * 0.04 },
    { x: cx + sign * R * 0.46, y: cy + R * 0.30 }
  ];
  const rawPos = defaultOffsets[slotIndex] || { x: cx + sign * R * 0.4, y: cy };

  const sp = speciesDB.find(s => s.id === speciesId) || speciesDB[0];
  const clampFn = team === 'B' ? clampToRightHalf : clampToLeftHalf;
  const pos = clampFn(state, rawPos.x, rawPos.y, sp.radius * SPHISH_SCALE);

  const c = createSphish({
    team,
    speciesId,
    instinctId,
    attackId,
    defenseId,
    color,
    x: pos.x,
    y: pos.y
  });
  if (!c) return null;

  state.selectedFishId = c.id;
  addLog(`🎯 Added Team ${team} #${slotIndex + 1}: ${c.species.name} (${c.instinct.name}).`, team === 'B' ? 'text-rose-600' : 'text-blue-600');
  return c;
}

function removeSelectedSetupFish() {
  if (state.phase !== 'SETUP' || !state.selectedFishId) return;
  const idx = state.creatures.findIndex(c => c.id === state.selectedFishId);
  if (idx !== -1) {
    const [removed] = state.creatures.splice(idx, 1);
    addLog(`🗑️ Removed ${removed.species.name} from Team ${removed.team}.`, 'text-slate-500');
  }
  state.selectedFishId = null;
}

function quickFillSetup(team = 'A') {
  if (!speciesDB.length) return null;
  let lastCreated = null;
  while (state.creatures.filter(c => c.team === team).length < MAX_SPHISH_PER_TEAM) {
    const sp = speciesDB[Math.floor(Math.random() * speciesDB.length)];
    const atk = ATTACK_DB[Math.floor(Math.random() * ATTACK_DB.length)];
    const def = DEFENSE_DB[Math.floor(Math.random() * DEFENSE_DB.length)];
    lastCreated = createSetupFish(team, {
      speciesId: sp.id,
      instinctId: (sp.animal || '').toLowerCase() || 'natural',
      attackId: atk.id,
      defenseId: def.id,
      color: null
    });
  }
  const list = state.creatures.filter(c => c.team === team);
  return lastCreated || list[list.length - 1] || null;
}

function startBattleFromSetup() {
  if (!speciesDB.length) return;
  const teamA = state.creatures.filter(c => c.team === 'A');
  if (teamA.length < MAX_SPHISH_PER_TEAM) {
    addLog(`⚠️ Please place ${MAX_SPHISH_PER_TEAM} Team A (Blue) fish on the left half before starting!`, 'text-amber-600');
    return;
  }

  for (const c of teamA) {
    const pos = clampToLeftHalf(state, c.x, c.y, c.radius);
    c.x = pos.x;
    c.y = pos.y;
    c.vx = 0;
    c.vy = 0;
    c.angle = 0;
  }

  const teamB = state.creatures.filter(c => c.team === 'B');
  for (const c of teamB) {
    const pos = clampToRightHalf(state, c.x, c.y, c.radius);
    c.x = pos.x;
    c.y = pos.y;
    c.vx = 0;
    c.vy = 0;
    c.angle = Math.PI;
  }

  // Auto-fill any empty Team B slots on the right half
  const { cx, cy, R } = state.bowl;
  const rightOffsets = [
    { x: cx + R * 0.46, y: cy - R * 0.24 },
    { x: cx + R * 0.34, y: cy + R * 0.04 },
    { x: cx + R * 0.46, y: cy + R * 0.30 }
  ];
  for (let i = teamB.length; i < MAX_SPHISH_PER_TEAM; i++) {
    const spB = speciesDB[Math.floor(Math.random() * speciesDB.length)];
    const atkB = ATTACK_DB[Math.floor(Math.random() * ATTACK_DB.length)];
    const defB = DEFENSE_DB[Math.floor(Math.random() * DEFENSE_DB.length)];
    const pos = clampToRightHalf(state, rightOffsets[i].x, rightOffsets[i].y, spB.radius * SPHISH_SCALE);
    createSphish({
      team: 'B',
      speciesId: spB.id,
      instinctId: 'natural',
      attackId: atkB.id,
      defenseId: defB.id,
      x: pos.x,
      y: pos.y
    });
  }

  state.selectedFishId = null;
  state.phase = 'DRAINING';
  state.elapsed = 0;
  state.waterLevel = 1.0;
  state.finaleTimer = SUDDEN_DEATH_SEC;
  state.paused = false;
  const drySec = Math.min(DRY_REGULATION_SEC, Math.max(0, state.drainDuration - 5));
  addLog(`⚔️ Battle Started! ${state.drainDuration}s match (final ${drySec}s dry floor) + ${SUDDEN_DEATH_SEC}s Sudden Death if tied.`, 'text-emerald-700 font-bold');
}

function loadQuietTankPreset() {
  if (!speciesDB.length) return;
  resetBowl('DRAINING');
  const { cx, cy, R } = state.bowl;
  const mA = speciesDB.find(s => s.id === 'mantis_giant_asian')?.id || speciesDB[0].id;
  const mB = speciesDB.find(s => s.id === 'mantis_eastern_treerunner')?.id || speciesDB[1]?.id || speciesDB[0].id;

  createSphish({ team: 'A', speciesId: mA, instinctId: 'natural', attackId: 'lightsaber', defenseId: 'bwd_warp', x: cx - R * 0.38, y: cy + 40 });
  createSphish({ team: 'A', speciesId: 'saltwater_croc', instinctId: 'natural', attackId: 'broadsword', defenseId: 'ice', x: cx - R * 0.50, y: cy - 30 });
  createSphish({ team: 'B', speciesId: mB, instinctId: 'natural', attackId: 'bubblerifle', defenseId: 'ice', x: cx + R * 0.38, y: cy + 40 });
  createSphish({ team: 'B', speciesId: 'gharial', instinctId: 'natural', attackId: 'harpoon', defenseId: 'fwd_warp', x: cx + R * 0.50, y: cy - 30 });

  addLog('🐊 Loaded Quiet Tank with Mantises & Crocs!', 'text-emerald-700');
}

function loadRandom3v3Preset() {
  if (!speciesDB.length) return;
  resetBowl('DRAINING');
  const { cx, cy, R } = state.bowl;
  for (let i = 0; i < MAX_SPHISH_PER_TEAM; i++) {
    const spA = speciesDB[Math.floor(Math.random() * speciesDB.length)];
    const atkA = ATTACK_DB[Math.floor(Math.random() * ATTACK_DB.length)];
    const defA = DEFENSE_DB[Math.floor(Math.random() * DEFENSE_DB.length)];
    createSphish({ team: 'A', speciesId: spA.id, instinctId: 'natural', attackId: atkA.id, defenseId: defA.id, x: cx - R * 0.44, y: cy - 55 + i * 60 });

    const spB = speciesDB[Math.floor(Math.random() * speciesDB.length)];
    const atkB = ATTACK_DB[Math.floor(Math.random() * ATTACK_DB.length)];
    const defB = DEFENSE_DB[Math.floor(Math.random() * DEFENSE_DB.length)];
    createSphish({ team: 'B', speciesId: spB.id, instinctId: 'natural', attackId: atkB.id, defenseId: defB.id, x: cx + R * 0.44, y: cy - 55 + i * 60 });
  }
  addLog('🎲 Spawned Random 3v3 Match (500 HP each)!', 'text-indigo-600');
}

function finishMatch() {
  const wasSuddenDeath = state.phase === 'SUDDEN_DEATH';
  state.phase = 'FINISHED';

  const teamA = state.creatures.filter(c => c.team === 'A' && c.hp > 0);
  const teamB = state.creatures.filter(c => c.team === 'B' && c.hp > 0);
  const rawHpA = getTeamTotalHp(state, 'A');
  const rawHpB = getTeamTotalHp(state, 'B');
  const hpA = Math.round(rawHpA);
  const hpB = Math.round(rawHpB);

  let title = "It's a Draw!";
  if (rawHpA > rawHpB + 0.001) title = '🔵 Team A Wins!';
  else if (rawHpB > rawHpA + 0.001) title = '🔴 Team B Wins!';

  const modeNote = wasSuddenDeath ? ' • Sudden Death' : '';
  document.getElementById('winnerTitle').textContent = title;
  document.getElementById('winnerSub').textContent = `Team A: ${hpA} HP (${teamA.length} alive)  •  Team B: ${hpB} HP (${teamB.length} alive)${modeNote}`;
  document.getElementById('winnerOverlay').classList.remove('hidden');
  addLog(`🏆 Match Finished — ${title} (A: ${hpA} HP vs B: ${hpB} HP)`, 'text-indigo-700 font-extrabold');
}

function render() {
  ctx.clearRect(0, 0, state.width, state.height);
  drawBowlBack(ctx, state);
  drawPlacementOverlay(ctx, state);

  if (state.phase === 'SETUP') {
    const activeFish = drag.fish || state.creatures.find(c => c.id === state.selectedFishId);
    if (activeFish) drawVisionArea(ctx, state, activeFish);
  }

  for (const b of state.bubbles) {
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fillStyle = b.isDrain ? 'rgba(14, 165, 233, 0.45)' : 'rgba(255, 255, 255, 0.72)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.6)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  const teamA = state.creatures.filter(c => c.team === 'A');
  const teamB = state.creatures.filter(c => c.team === 'B');
  const timeSec = performance.now() / 1000;
  for (const c of state.creatures) {
    const setupSlot = state.phase === 'SETUP'
      ? ((c.team === 'B' ? teamB : teamA).indexOf(c) + 1)
      : null;
    const isSelected = state.phase === 'SETUP' && c.id === state.selectedFishId;
    renderer.drawSphish(ctx, c, {
      isSelected,
      setupSlot,
      equipCardsEnabled: false,
      timeSec
    });
  }

  for (const p of state.projectiles) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = p.color;
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  for (const e of state.effects) {
    const t = e.life / e.maxLife;
    ctx.save();
    ctx.globalAlpha = Math.max(0, t);
    if (e.type === 'ring') {
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.radius * (1.25 - t * 0.4), 0, Math.PI * 2);
      ctx.strokeStyle = e.color;
      ctx.lineWidth = 3 * t;
      ctx.stroke();
    } else if (e.type === 'slash') {
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.radius, e.angle - 0.65, e.angle + 0.65);
      ctx.strokeStyle = e.color;
      ctx.lineWidth = 4 * t;
      ctx.stroke();
    } else if (e.type === 'text') {
      ctx.font = 'bold 11px Inter';
      ctx.fillStyle = e.color;
      ctx.textAlign = 'center';
      ctx.fillText(e.text, e.x, e.y - (1 - t) * 18);
    }
    ctx.restore();
  }

  drawBowlFrontGlass(ctx, state);
  updateHUD(state);
}

let lastTime = 0;
function loop(ts) {
  if (!lastTime) lastTime = ts;
  const dt = Math.min(0.05, (ts - lastTime) / 1000);
  lastTime = ts;
  updateSimulation(state, dt, { addLog, finishMatch });
  render();
  requestAnimationFrame(loop);
}

// Pointer Dragging & Click-to-Edit in SETUP mode, Tap Glass in active modes
const drag = { fish: null, startX: 0, startY: 0, offsetX: 0, offsetY: 0, moved: false };

function getCanvasCoords(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: e.clientX - rect.left,
    y: e.clientY - rect.top
  };
}

function findFishAt(x, y) {
  for (let i = state.creatures.length - 1; i >= 0; i--) {
    const c = state.creatures[i];
    if (Math.hypot(x - c.x, y - c.y) <= c.radius + 10) return c;
  }
  return null;
}

canvas.addEventListener('pointerdown', (e) => {
  const { x, y } = getCanvasCoords(e);
  if (state.phase === 'SETUP') {
    const hit = findFishAt(x, y);
    if (hit) {
      canvas.setPointerCapture(e.pointerId);
      drag.fish = hit;
      drag.startX = x;
      drag.startY = y;
      drag.offsetX = hit.x - x;
      drag.offsetY = hit.y - y;
      drag.moved = false;

      state.selectedFishId = hit.id;
      uiApi?.syncBuilderFromFish(hit);
      canvas.style.cursor = 'grabbing';
    } else {
      state.selectedFishId = null;
      uiApi?.syncBuilderFromFish(null);
    }
    return;
  }

  if (y >= getWaterSurfaceY(state) && y <= state.bowl.bottomY && Math.abs(x - state.bowl.cx) <= getBowlHalfWidthAtY(state.bowl, y)) {
    spawnTapBubbles(x, y);
  }
});

canvas.addEventListener('pointermove', (e) => {
  const { x, y } = getCanvasCoords(e);
  if (state.phase === 'SETUP') {
    if (drag.fish) {
      if (Math.hypot(x - drag.startX, y - drag.startY) > 4) drag.moved = true;
      const clampFn = drag.fish.team === 'B' ? clampToRightHalf : clampToLeftHalf;
      const clamped = clampFn(state, x + drag.offsetX, y + drag.offsetY, drag.fish.radius);
      drag.fish.x = clamped.x;
      drag.fish.y = clamped.y;
    } else {
      canvas.style.cursor = findFishAt(x, y) ? 'grab' : 'default';
    }
  } else {
    canvas.style.cursor = 'pointer';
  }
});

function finishDrag() {
  if (!drag.fish) return;
  const fish = drag.fish;
  if (drag.moved) {
    const teamList = state.creatures.filter(c => c.team === fish.team);
    const slotNum = teamList.indexOf(fish) + 1;
    addLog(`📍 Moved Team ${fish.team} #${slotNum} (${fish.species.name}).`, fish.team === 'B' ? 'text-rose-600' : 'text-sky-600');
  }
  drag.fish = null;
  drag.moved = false;
  canvas.style.cursor = state.phase === 'SETUP' ? 'grab' : 'pointer';
}

canvas.addEventListener('pointerup', finishDrag);
canvas.addEventListener('pointercancel', finishDrag);

window.addEventListener('resize', () => {
  updateBowlGeometry(state, canvas, ctx, wrapper);
  if (state.phase === 'SETUP') {
    for (const c of state.creatures) {
      const clampFn = c.team === 'B' ? clampToRightHalf : clampToLeftHalf;
      const clamped = clampFn(state, c.x, c.y, c.radius);
      c.x = clamped.x;
      c.y = clamped.y;
    }
  }
});

async function boot() {
  updateBowlGeometry(state, canvas, ctx, wrapper);
  try {
    const loaded = await loadAllAnimals();
    speciesDB = loaded.map(normalizeSpecies);
  } catch (err) {
    console.warn('Could not load card/manifest.js:', err);
  }

  uiApi = initUI(state, { speciesDB, instinctDB: INSTINCT_DB, attackDB: ATTACK_DB, defenseDB: DEFENSE_DB }, {
    createSphish,
    createSetupFish,
    updateSphishConfig,
    removeSelectedSetupFish,
    quickFillSetup,
    startBattleFromSetup,
    enterSetupMode,
    loadQuietTankPreset,
    loadRandom3v3Preset,
    tapRandom: () => spawnTapBubbles(state.bowl.cx + (Math.random() - 0.5) * 140, getWaterSurfaceY(state) + 70)
  });

  enterSetupMode();
  requestAnimationFrame(loop);
}

boot();
