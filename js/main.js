// File: js/main.js
// Summary: Top-down arena entry point with free 1v1..8v8 deployment, drag-to-position,
//          3-2-1-FIGHT countdown overlay, Y-sorted rendering, foreground grapple clamps,
//          comic impact VFX, and elimination finish.

import { loadAllAnimals, ATTACK_DB, DEFENSE_DB, INSTINCT_DB } from '../card/manifest.js';
import {
  updateBowlGeometry, drawBowlBack, drawBowlFrontGlass,
  clampToLeftHalf, clampToRightHalf, drawPlacementOverlay, drawVisionArea
} from './engine/fish_bowl.js';
import {
  updateSimulation, canSpawnOnTeam, getTeamTotalHp, getActiveInstinctId,
  MAX_SPHISH_PER_TEAM, COUNTDOWN_SECONDS
} from './engine/combat.js';
import { SphishRenderer } from './engine/renderer.js';
import { initUI, updateHUD, addLog } from './engine/ui/hud.js';
import { unlockAudio, playSfx } from './engine/sfx.js';

const WARRIOR_SCALE = 1.08;

const canvas = document.getElementById('bowlCanvas');
const ctx = canvas.getContext('2d');
const wrapper = document.getElementById('canvasWrapper');
const renderer = new SphishRenderer();

let speciesDB = [];
let uiApi = null;

const state = {
  width: 720,
  height: 460,
  bowl: { cx: 360, cy: 230, rx: 320, ry: 200, cropHalfW: 270, R: 270, leftX: 90, rightX: 630, topY: 30, bottomY: 430, floorHalfW: 270 },
  elapsed: 0,
  phase: 'SETUP', // SETUP | COUNTDOWN | FIGHT | FINISHED
  countdownTimer: COUNTDOWN_SECONDS,
  fightBannerTimer: 0,
  hitStopTimer: 0,
  speedMult: 1,
  paused: false,
  creatures: [],
  effects: [],
  nextId: 1,
  selectedTeam: 'A',
  selectedFishId: null,
  selectedColor: null
};

// Unlock Web Audio on first click/tap
window.addEventListener('pointerdown', unlockAudio, { passive: true });

function normalizeSpecies(raw) {
  return {
    id: raw.id,
    animal: raw.animal || raw.category || 'Unknown',
    name: raw.name,
    defaultColor: raw.defaultColor || '#65a30d',
    major: raw.major || raw.majorDesc || '',
    minor: raw.minor || raw.minorDesc || '',
    leak: raw.leak || '',
    speed: raw.speed ?? raw.stats?.speed ?? 65,
    turnRate: raw.turnRate ?? (raw.stats?.turnMult ? 2.2 * raw.stats.turnMult : 2.2),
    radius: raw.radius ?? raw.stats?.radius ?? 24,
    biteRange: raw.biteRange ?? Math.round(38 * (raw.stats?.rangeMult || 1)),
    biteDmg: raw.biteDmg ?? 32,
    biteCd: raw.biteCd ?? 1.3,
    ...raw
  };
}

function createSphish({ team, speciesId, instinctId = 'natural', attackId, defenseId, color, x, y }) {
  if (!speciesDB.length) return null;
  if (!canSpawnOnTeam(state, team)) {
    addLog(`⚠️ Team ${team} is at the ${MAX_SPHISH_PER_TEAM}-warrior cap.`, 'text-amber-600');
    return null;
  }

  const sp = speciesDB.find(s => s.id === speciesId) || speciesDB[0];
  const inst = INSTINCT_DB.find(i => i.id === instinctId && instinctId !== 'natural')
    || INSTINCT_DB.find(i => i.id === (sp.animal || '').toLowerCase())
    || INSTINCT_DB[0];
  const atk = ATTACK_DB.find(a => a.id === attackId) || ATTACK_DB[0];
  const def = DEFENSE_DB.find(d => d.id === defenseId) || DEFENSE_DB[0];

  const baseRadius = sp.radius * WARRIOR_SCALE;
  const baseHp = sp.baseHp || 500;

  const clampFn = team === 'B' ? clampToRightHalf : clampToLeftHalf;
  const fallbackX = state.bowl.cx + (team === 'B' ? 1 : -1) * (state.bowl.cropHalfW * 0.45);
  const fallbackY = state.bowl.cy + (Math.random() - 0.5) * (state.bowl.ry * 0.8);
  const pos = clampFn(state, x ?? fallbackX, y ?? fallbackY, baseRadius);

  const c = {
    id: state.nextId++,
    team,
    species: sp,
    instinct: inst,
    attack: atk,
    defense: def,
    color: color || sp.defaultColor,
    x: pos.x,
    y: pos.y,
    vx: 0,
    vy: 0,
    angle: team === 'A' ? 0 : Math.PI,
    radius: baseRadius,
    baseRadius,
    hp: baseHp,
    maxHp: baseHp,
    atkCd: 0.25 + Math.random() * 0.25,
    statusTag: '',
    emote: '',
    emoteTimer: 0,
    stealthed: false,
    puffedTimer: 0,
    puffCd: 0,
    quillCd: 0,
    stunTimer: 0,
    venomTimer: 0,
    venomDps: 10,
    pctPoisonTimer: 0,
    pctPoisonDps: 0,
    slowTimer: 0,
    chargeMeter: 0,
    frenzyActive: false,
    packBoost: false,
    evadeCd: 0,
    backoffTimer: 0,
    slitherPhase: Math.random() * Math.PI * 2,
    hitFlash: 0,
    swingAnim: 0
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

  fish.species = sp;
  fish.instinct = inst;
  fish.color = cfg.color || sp.defaultColor;
  fish.baseRadius = sp.radius * WARRIOR_SCALE;
  fish.radius = fish.baseRadius;
  fish.maxHp = sp.baseHp || 500;
  fish.hp = fish.maxHp;

  const clampFn = fish.team === 'B' ? clampToRightHalf : clampToLeftHalf;
  const clamped = clampFn(state, fish.x, fish.y, fish.radius);
  fish.x = clamped.x;
  fish.y = clamped.y;
}

function resetArena(phase = 'SETUP') {
  state.elapsed = 0;
  state.phase = phase;
  state.countdownTimer = COUNTDOWN_SECONDS;
  state.fightBannerTimer = 0;
  state.hitStopTimer = 0;
  state.creatures = [];
  state.effects = [];
  state.selectedFishId = null;
  state.paused = false;

  const btnPause = document.getElementById('btnPause');
  if (btnPause) btnPause.textContent = '⏸ Pause';
  const overlay = document.getElementById('winnerOverlay');
  if (overlay) overlay.classList.add('hidden');
  const logEl = document.getElementById('eventLog');
  if (logEl) logEl.innerHTML = '';
}

function enterSetupMode() {
  resetArena('SETUP');
  addLog('🎯 Setup Mode: Freely deploy Blue (Left) & Red (Right) warriors. Drag to position, click to edit, then hit Start!', 'text-emerald-700 font-semibold');
}

function getFormationOffset(team, slotIndex) {
  const { cx, cy, cropHalfW, ry } = state.bowl;
  const sign = team === 'B' ? 1 : -1;
  const col = Math.floor(slotIndex / 3);
  const row = slotIndex % 3;
  const xFrac = col === 0 ? 0.42 : (col === 1 ? 0.68 : 0.25);
  const yOffsets = [0, -ry * 0.40, ry * 0.40];
  return {
    x: cx + sign * cropHalfW * xFrac,
    y: cy + yOffsets[row] + (col > 0 ? (row === 0 ? 18 : 0) : 0)
  };
}

function createSetupFish(team, { speciesId, instinctId, attackId, defenseId, color }) {
  if (!speciesDB.length) {
    addLog('⚠️ Species data failed to load — check Console for missing .js files.', 'text-rose-600');
    return null;
  }
  const list = state.creatures.filter(c => c.team === team);
  if (list.length >= MAX_SPHISH_PER_TEAM) return null;

  const rawPos = getFormationOffset(team, list.length);
  const c = createSphish({
    team, speciesId, instinctId, attackId, defenseId, color,
    x: rawPos.x, y: rawPos.y
  });
  if (!c) return null;

  state.selectedFishId = c.id;
  addLog(`➕ Deployed Team ${team} #${list.length + 1}: ${c.species.name}.`, team === 'B' ? 'text-rose-600' : 'text-blue-600');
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

function quickFillSetup(team = 'A', targetCount = 3) {
  if (!speciesDB.length) return null;
  const landPool = speciesDB.filter(s => !['Shark', 'Pufferfish'].includes(s.animal));
  const pool = landPool.length ? landPool : speciesDB;
  let lastCreated = null;
  const cap = Math.min(MAX_SPHISH_PER_TEAM, targetCount);

  while (state.creatures.filter(c => c.team === team).length < cap) {
    const sp = pool[Math.floor(Math.random() * pool.length)];
    lastCreated = createSetupFish(team, {
      speciesId: sp.id,
      instinctId: (sp.animal || '').toLowerCase() || 'natural',
      color: null
    });
  }
  const list = state.creatures.filter(c => c.team === team);
  return lastCreated || list[list.length - 1] || null;
}

function beginCountdown() {
  for (const c of state.creatures) {
    const clampFn = c.team === 'B' ? clampToRightHalf : clampToLeftHalf;
    const pos = clampFn(state, c.x, c.y, c.radius);
    c.x = pos.x;
    c.y = pos.y;
    c.vx = 0;
    c.vy = 0;
    c.angle = c.team === 'A' ? 0 : Math.PI;
  }

  state.selectedFishId = null;
  state.phase = 'COUNTDOWN';
  state.countdownTimer = COUNTDOWN_SECONDS;
  state.fightBannerTimer = 0;
  state.elapsed = 0;
  state.paused = false;

  unlockAudio();
  playSfx('count');
  addLog('🔔 3... 2... 1... Get ready!', 'text-amber-700 font-bold');
}

function startBattleFromSetup() {
  if (!speciesDB.length) return;
  const teamA = state.creatures.filter(c => c.team === 'A');
  const teamB = state.creatures.filter(c => c.team === 'B');

  if (teamA.length === 0 || teamB.length === 0) {
    addLog('⚠️ Place at least 1 Blue warrior and 1 Red warrior before starting!', 'text-amber-600 font-semibold');
    return;
  }
  beginCountdown();
}

function loadQuietTankPreset() {
  if (!speciesDB.length) return;
  resetArena('SETUP');
  const { cx, cy, cropHalfW, ry } = state.bowl;

  const pick = (id, fallbackIdx) => speciesDB.find(s => s.id === id)?.id || speciesDB[fallbackIdx % speciesDB.length].id;

  createSphish({ team: 'A', speciesId: pick('mantis_giant_asian', 0), x: cx - cropHalfW * 0.38, y: cy - ry * 0.25 });
  createSphish({ team: 'A', speciesId: pick('desert_hedgehog', 1), x: cx - cropHalfW * 0.44, y: cy + ry * 0.25 });
  createSphish({ team: 'B', speciesId: pick('saltwater_croc', 2), x: cx + cropHalfW * 0.38, y: cy - ry * 0.25 });
  createSphish({ team: 'B', speciesId: pick('red_deer', 3), x: cx + cropHalfW * 0.44, y: cy + ry * 0.25 });

  addLog('⚔️ Loaded 2v2 Land Duel (Mantis & Hedgehog vs Crocodile & Deer)!', 'text-emerald-700');
  beginCountdown();
}

function loadRandom3v3Preset() {
  if (!speciesDB.length) return;
  resetArena('SETUP');
  const landPool = speciesDB.filter(s => !['Shark', 'Pufferfish'].includes(s.animal));
  const pool = landPool.length ? landPool : speciesDB;

  for (let i = 0; i < 3; i++) {
    const spA = pool[Math.floor(Math.random() * pool.length)];
    const posA = getFormationOffset('A', i);
    createSphish({ team: 'A', speciesId: spA.id, x: posA.x, y: posA.y });

    const spB = pool[Math.floor(Math.random() * pool.length)];
    const posB = getFormationOffset('B', i);
    createSphish({ team: 'B', speciesId: spB.id, x: posB.x, y: posB.y });
  }
  addLog('🎲 Loaded Random 3v3 Land Arena Match!', 'text-indigo-600');
  beginCountdown();
}

function finishMatch() {
  state.phase = 'FINISHED';
  playSfx('win');

  const teamA = state.creatures.filter(c => c.team === 'A' && c.hp > 0);
  const teamB = state.creatures.filter(c => c.team === 'B' && c.hp > 0);
  const hpA = Math.round(getTeamTotalHp(state, 'A'));
  const hpB = Math.round(getTeamTotalHp(state, 'B'));

  let title = "It's a Draw!";
  if (teamA.length > 0 && teamB.length === 0) title = '🔵 Blue Team Wins!';
  else if (teamB.length > 0 && teamA.length === 0) title = '🔴 Red Team Wins!';

  const titleEl = document.getElementById('winnerTitle');
  const subEl = document.getElementById('winnerSub');
  if (titleEl) titleEl.textContent = title;
  if (subEl) subEl.textContent = `Blue: ${teamA.length} alive (${hpA} HP)  •  Red: ${teamB.length} alive (${hpB} HP)  •  ${state.elapsed.toFixed(1)}s`;
  const overlay = document.getElementById('winnerOverlay');
  if (overlay) overlay.classList.remove('hidden');

  addLog(`🏆 ${title} (${state.elapsed.toFixed(1)}s)`, 'text-indigo-700 font-extrabold');
}

function drawCountdownBanner() {
  const { cx, cy } = state.bowl;
  if (state.phase === 'COUNTDOWN') {
    const num = Math.max(1, Math.ceil(state.countdownTimer));
    const frac = state.countdownTimer - Math.floor(state.countdownTimer);
    const scale = 1 + frac * 0.35;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.font = '900 84px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#0f172a';
    ctx.strokeText(String(num), 0, 0);
    ctx.fillStyle = '#fef08a';
    ctx.fillText(String(num), 0, 0);
    ctx.restore();
  } else if (state.phase === 'FIGHT' && state.fightBannerTimer > 0) {
    const alpha = Math.min(1, state.fightBannerTimer / 0.35);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(cx, cy);
    ctx.font = '900 68px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#0f172a';
    ctx.strokeText('FIGHT!', 0, 0);
    ctx.fillStyle = '#fb7185';
    ctx.fillText('FIGHT!', 0, 0);
    ctx.restore();
  }
}

function render() {
  ctx.clearRect(0, 0, state.width, state.height);
  drawBowlBack(ctx, state);
  drawPlacementOverlay(ctx, state);

  // Selected or dragged warrior's vision area in SETUP
  if (state.phase === 'SETUP') {
    const activeFish = drag.fish || state.creatures.find(c => c.id === state.selectedFishId);
    if (activeFish) drawVisionArea(ctx, state, activeFish);
  }

  // Y-sorted top-down warriors
  const teamA = state.creatures.filter(c => c.team === 'A');
  const teamB = state.creatures.filter(c => c.team === 'B');
  const sorted = [...state.creatures].sort((a, b) => a.y - b.y);
  const timeSec = performance.now() / 1000;

  for (const c of sorted) {
    const setupSlot = state.phase === 'SETUP'
      ? ((c.team === 'B' ? teamB : teamA).indexOf(c) + 1)
      : null;
    const isSelected = state.phase === 'SETUP' && c.id === state.selectedFishId;
    renderer.drawSphish(ctx, c, {
      isSelected,
      setupSlot,
      instinctId: getActiveInstinctId(c),
      timeSec
    });
  }

  // Foreground grapple clamps (draws active Mantis arms OVER the victim)
  renderer.drawForegroundOverlays(ctx, state, timeSec);

  // Comic Impact VFX Layer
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
    } else if (e.type === 'spark') {
      ctx.translate(e.x, e.y);
      ctx.rotate((1 - t) * 0.8);
      const outer = e.radius * (1.25 - t * 0.3);
      const inner = outer * 0.36;
      ctx.beginPath();
      for (let i = 0; i < 16; i++) {
        const rad = i % 2 === 0 ? outer : inner;
        const a = (i / 16) * Math.PI * 2;
        i === 0 ? ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad) : ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fillStyle = e.color;
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    } else if (e.type === 'chomp') {
      ctx.translate(e.x, e.y);
      ctx.rotate(e.angle);
      const gap = 8 * t;
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.4;
      for (const side of [-1, 1]) {
        for (let k = -1; k <= 1; k++) {
          ctx.beginPath();
          ctx.moveTo(k * 7 - 3, side * (gap + 7));
          ctx.lineTo(k * 7, side * gap);
          ctx.lineTo(k * 7 + 3, side * (gap + 7));
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }
    } else if (e.type === 'quills') {
      ctx.translate(e.x, e.y);
      const dist = e.radius * (1.2 - t * 0.6);
      ctx.strokeStyle = e.color;
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (dist * 0.55), Math.sin(a) * (dist * 0.55));
        ctx.lineTo(Math.cos(a) * dist, Math.sin(a) * dist);
        ctx.stroke();
      }
    } else if (e.type === 'text') {
      ctx.font = 'bold 12px Inter';
      ctx.fillStyle = e.color;
      ctx.textAlign = 'center';
      ctx.fillText(e.text, e.x, e.y - (1 - t) * 20);
    }
    ctx.restore();
  }

  drawBowlFrontGlass(ctx, state);
  drawCountdownBanner();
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

// Pointer Dragging & Click-to-Edit in SETUP mode
const drag = { fish: null, startX: 0, startY: 0, offsetX: 0, offsetY: 0, moved: false };

function getCanvasCoords(e) {
  const rect = canvas.getBoundingClientRect();
  return { x: e.clientX - rect.left, y: e.clientY - rect.top };
}

function findFishAt(x, y) {
  for (let i = state.creatures.length - 1; i >= 0; i--) {
    const c = state.creatures[i];
    if (Math.hypot(x - c.x, y - c.y) <= c.radius + 10) return c;
  }
  return null;
}

canvas.addEventListener('pointerdown', (e) => {
  unlockAudio();
  if (state.phase !== 'SETUP') return;
  const { x, y } = getCanvasCoords(e);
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
});

canvas.addEventListener('pointermove', (e) => {
  if (state.phase !== 'SETUP') {
    canvas.style.cursor = 'default';
    return;
  }
  const { x, y } = getCanvasCoords(e);
  if (drag.fish) {
    if (Math.hypot(x - drag.startX, y - drag.startY) > 4) drag.moved = true;
    const clampFn = drag.fish.team === 'B' ? clampToRightHalf : clampToLeftHalf;
    const clamped = clampFn(state, x + drag.offsetX, y + drag.offsetY, drag.fish.radius);
    drag.fish.x = clamped.x;
    drag.fish.y = clamped.y;
  } else {
    canvas.style.cursor = findFishAt(x, y) ? 'grab' : 'default';
  }
});

function finishDrag() {
  if (!drag.fish) return;
  const fish = drag.fish;
  if (drag.moved) {
    const teamList = state.creatures.filter(c => c.team === fish.team);
    const slotNum = teamList.indexOf(fish) + 1;
    addLog(`📍 Moved Team ${fish.team} #${slotNum} (${fish.species.name}).`, fish.team === 'B' ? 'text-rose-600' : 'text-blue-600');
  }
  drag.fish = null;
  drag.moved = false;
  canvas.style.cursor = state.phase === 'SETUP' ? 'grab' : 'default';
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
    loadRandom3v3Preset
  });

  enterSetupMode();
  requestAnimationFrame(loop);
}

boot();
