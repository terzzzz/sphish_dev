import { loadAllAnimals } from '../card/manifest.js';
import {
  updateBowlGeometry, getBowlHalfWidthAtY, getWaterSurfaceY,
  drawBowlBack, drawBowlFrontGlass
} from './engine/fish_bowl.js';
import { updateSimulation, spawnEffect } from './engine/combat.js';
import { SphishRenderer, DEFAULT_SPHERE_RADII } from './engine/renderer.js';
import { ShapeEditor } from './engine/shape_editor.js';
import { initUI, updateHUD, addLog } from './engine/ui/hud.js';

const ATTACK_DB = [
  { id: 'broadsword',  cat: 'Slashers', name: 'Iron Broadsword', desc: 'Wide front arc, heavy knockback push.', dmg: 38, cd: 1.7, range: 46, type: 'melee', kb: 120, color: '#94a3b8' },
  { id: 'lightsaber',  cat: 'Slashers', name: 'Light Saber', desc: 'Wide arc, ignores 30% DR + 2s plasma burn.', dmg: 34, cd: 1.5, range: 48, type: 'melee', kb: 45, pierceDr: 0.30, burn: 2.0, color: '#38bdf8' },
  { id: 'cleavers',    cat: 'Slashers', name: 'Twin Cleavers', desc: '+35% swing speed, narrower arc, low knockback.', dmg: 24, cd: 1.0, range: 38, type: 'melee', kb: 25, color: '#cbd5e1' },
  { id: 'spindrill',   cat: 'Piercers', name: 'Spin Drill', desc: 'Fast thrust; +40% bonus dmg vs stationary/curled targets.', dmg: 30, cd: 1.2, range: 42, type: 'melee', kb: 35, bonusStill: 1.4, color: '#f59e0b' },
  { id: 'harpoon',     cat: 'Piercers', name: 'Harpoon Lance', desc: 'Long thrust that pulls target slightly inward.', dmg: 28, cd: 1.5, range: 64, type: 'melee', kb: -95, color: '#ec4899' },
  { id: 'bubblerifle', cat: 'Blasters', name: 'Bubble Rifle', desc: 'Ranged fast bubbles with pushback.', dmg: 24, cd: 1.35, range: 175, type: 'ranged', projSpeed: 230, kb: 75, color: '#38bdf8' },
  { id: 'inkcannon',   cat: 'Blasters', name: 'Ink Cannon', desc: 'Slower ink glob that scrambles target steering for 1.5s.', dmg: 22, cd: 1.7, range: 165, type: 'ranged', projSpeed: 165, kb: 20, scramble: 1.5, color: '#312e81' }
];

const DEFENSE_DB = [
  { id: 'nil',      name: 'NIL (No Shield)', desc: 'Unburdened: +10% base swim speed. No shield proc.', color: null },
  { id: 'ice',      name: 'Ice Shield', desc: '5% chance on hit to freeze attacker for 0.5s.', color: '#67e8f9' },
  { id: 'fwd_warp', name: 'Forward Warp Shield', desc: '10% chance on melee hit to negate & warp attacker ahead.', color: '#22d3ee' },
  { id: 'bwd_warp', name: 'Backward Warp Shield', desc: '10% chance on melee hit to negate & warp attacker behind.', color: '#a855f7' },
  { id: 'rubber',   name: 'Rubber Shield', desc: '25% chance on ranged hit to reflect projectile back.', color: '#facc15' }
];

// Built-in fallback species so presets work while you add more animal folders
const FALLBACK_SPECIES = [
  { id: 'saltwater_croc', animal: 'Crocodile', name: 'Saltwater Crocodile', defaultColor: '#3f6212', major: 'Floats motionless; heavy lunge bite (-20% DR).', minor: 'Highest bite damage & lunge; 1.5s pause on miss.', leak: 'Very slow turn rate.', speed: 32, turnRate: 0.9, radius: 25, biteRange: 56, biteDmg: 68, biteCd: 2.3, dr: 0.20, lunge: 130 },
  { id: 'gharial', animal: 'Crocodile', name: 'Gharial', defaultColor: '#4d7c0f', major: 'Floats motionless; heavy lunge bite (-18% DR).', minor: 'Wide sweeping snout arc; lower single-hit burst.', leak: 'Very slow turn rate.', speed: 36, turnRate: 1.1, radius: 24, biteRange: 52, biteDmg: 42, biteCd: 1.7, dr: 0.18, wideArc: true },
  { id: 'mouse_deer', animal: 'Deer', name: 'Mouse-Deer', defaultColor: '#92400e', major: 'Skittish; sprints +55% speed near threats.', minor: 'Tiny fisheye radius makes it very evasive.', leak: 'Easily knocked back.', speed: 106, turnRate: 4.0, radius: 16, biteRange: 26, biteDmg: 18, biteCd: 1.7, kbMult: 1.5 },
  { id: 'european_hedgehog', animal: 'Hedgehog', name: 'European Hedgehog', defaultColor: '#78716c', major: 'Curls into quill ball when bumped or <60% HP.', minor: 'Heavy quills deal high contact damage + knockback.', leak: 'Immobile while curled.', speed: 52, turnRate: 2.2, radius: 21, biteRange: 30, biteDmg: 24, biteCd: 1.7, quillDmg: 32, quillKb: 110 },
  { id: 'porcupine_puffer', animal: 'Pufferfish', name: 'Porcupine Puffer', defaultColor: '#eab308', major: 'Swells to 1.5x size for 4s when hit.', minor: 'Reflects 35% melee damage while puffed.', leak: 'Swims 60% slower while puffed.', speed: 60, turnRate: 2.4, radius: 21, biteRange: 32, biteDmg: 24, biteCd: 1.7, puffReflect: 0.35, puffDur: 5.0 },
  { id: 'honeybee', animal: 'Bee', name: 'Honeybee', defaultColor: '#f59e0b', major: 'Zigzag patrol; grudge chase; final sting on KO.', minor: '+20% speed near friendly squadmates.', leak: 'Faints immediately on final sting.', speed: 84, turnRate: 3.4, radius: 18, biteRange: 30, biteDmg: 26, biteCd: 1.3, swarmBond: true }
];

const canvas = document.getElementById('bowlCanvas');
const ctx = canvas.getContext('2d');
const wrapper = document.getElementById('canvasWrapper');
const renderer = new SphishRenderer();

let speciesDB = [...FALLBACK_SPECIES];

const state = {
  width: 600,
  height: 520,
  bowl: { cx: 300, cy: 265, R: 220, topY: 105, bottomY: 450, floorHalfW: 118 },
  drainDuration: 60,
  elapsed: 0,
  waterLevel: 1.0,
  phase: 'DRAINING',
  finaleTimer: 10.0,
  speedMult: 1,
  paused: false,
  creatures: [],
  projectiles: [],
  effects: [],
  bubbles: [],
  tapSpots: [],
  wildSpawnTimer: 2.5,
  nextId: 1,
  selectedTeam: 'A',
  selectedColor: null,
  selectedShapeRadii: [...DEFAULT_SPHERE_RADII],
  selectedShapeKey: 'sphere'
};

function normalizeSpecies(raw) {
  return {
    id: raw.id,
    animal: raw.animal || raw.category || 'Unknown',
    name: raw.name,
    img: raw.img || null,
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
    ...raw
  };
}

function createSphish({ team, speciesId, attackId, defenseId, color, isWild = false, x, y, shapeRadii, shapeKey }) {
  const sp = speciesDB.find(s => s.id === speciesId) || speciesDB[0];
  const atk = ATTACK_DB.find(a => a.id === attackId) || ATTACK_DB[0];
  const def = DEFENSE_DB.find(d => d.id === defenseId) || DEFENSE_DB[0];

  const surfY = getWaterSurfaceY(state);
  const spawnY = y !== undefined ? y : (surfY + 30 + Math.random() * Math.max(20, state.bowl.bottomY - surfY - 60));
  const halfW = Math.max(20, getBowlHalfWidthAtY(state.bowl, spawnY) - 34);
  const spawnX = x !== undefined ? x : (state.bowl.cx + (Math.random() - 0.5) * halfW * 1.6);

  const scale = isWild ? 0.65 : 1.0;
  const baseHp = isWild ? 130 : (sp.baseHp || 500);

  const c = {
    id: state.nextId++,
    team,
    isWild,
    species: sp,
    attack: atk,
    defense: def,
    color: color || (isWild ? '#a7f3d0' : sp.defaultColor),
    x: spawnX,
    y: spawnY,
    vx: (Math.random() - 0.5) * 30,
    vy: (Math.random() - 0.5) * 20,
    angle: team === 'A' ? 0 : Math.PI,
    radius: sp.radius * scale,
    baseRadius: sp.radius * scale,
    shapeRadii: isWild ? DEFAULT_SPHERE_RADII : (shapeRadii || [...state.selectedShapeRadii]),
    shapeKey: isWild ? 'sphere' : (shapeKey || state.selectedShapeKey),
    hp: baseHp,
    maxHp: baseHp,
    level: 1,
    exp: 0,
    atkCd: 0.4 + Math.random() * 0.6,
    statusTag: isWild ? '🐟 Wild' : '',
    idleTime: sp.camo ? 10 : 0,
    stealthed: !!sp.camo,
    curledTimer: 0,
    puffedTimer: 0,
    puffCd: 0,
    frozenTimer: 0,
    scrambleTimer: 0,
    burnTimer: 0,
    recoveryTimer: 0,
    hopCd: 2.0,
    grudgeId: null,
    fuzzyUsed: false,
    preCurlUsed: false,
    hitFlash: 0,
    swingAnim: 0,
    wanderAngle: Math.random() * Math.PI * 2,
    wanderTimer: 1 + Math.random() * 2
  };
  state.creatures.push(c);
  return c;
}

function spawnWildPrey() {
  if (state.creatures.filter(c => c.isWild).length >= 4 || state.waterLevel < 0.12) return;
  const pastels = ['#bae6fd', '#bbf7d0', '#fde68a', '#fbcfe8'];
  createSphish({
    team: 'WILD',
    speciesId: 'mouse_deer',
    attackId: 'cleavers',
    defenseId: 'nil',
    color: pastels[Math.floor(Math.random() * pastels.length)],
    isWild: true
  });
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

function resetBowl() {
  state.elapsed = 0;
  state.waterLevel = 1.0;
  state.phase = 'DRAINING';
  state.finaleTimer = 10.0;
  state.creatures = [];
  state.projectiles = [];
  state.effects = [];
  state.bubbles = [];
  state.tapSpots = [];
  state.wildSpawnTimer = 1.5;
  state.paused = false;
  document.getElementById('btnPause').textContent = '⏸ Pause';
  document.getElementById('winnerOverlay').classList.add('hidden');
  document.getElementById('eventLog').innerHTML = '';
  addLog(`💧 Fresh bowl filled! Drain set to ${state.drainDuration}s + 10s Dry Finale.`, 'text-sky-600');
}

function loadQuietTankPreset() {
  resetBowl();
  const { cx, cy, R } = state.bowl;
  const imgSpecies = speciesDB.filter(s => s.img);
  const mA = imgSpecies[0]?.id || 'saltwater_croc';
  const mB = imgSpecies[1]?.id || imgSpecies[0]?.id || 'gharial';

  createSphish({ team: 'A', speciesId: mA, attackId: 'lightsaber', defenseId: 'bwd_warp', x: cx - R * 0.35, y: cy + 35, shapeRadii: DEFAULT_SPHERE_RADII, shapeKey: 'sphere' });
  createSphish({ team: 'A', speciesId: 'saltwater_croc', attackId: 'broadsword', defenseId: 'ice', x: cx - R * 0.48, y: cy - 20, shapeRadii: DEFAULT_SPHERE_RADII, shapeKey: 'sphere' });
  createSphish({ team: 'B', speciesId: mB, attackId: 'bubblerifle', defenseId: 'ice', x: cx + R * 0.35, y: cy + 35, shapeRadii: DEFAULT_SPHERE_RADII, shapeKey: 'sphere' });
  createSphish({ team: 'B', speciesId: 'gharial', attackId: 'harpoon', defenseId: 'fwd_warp', x: cx + R * 0.48, y: cy - 20, shapeRadii: DEFAULT_SPHERE_RADII, shapeKey: 'sphere' });

  spawnWildPrey();
  spawnWildPrey();
  addLog('🐊 Loaded Quiet Tank with your Mantis sprites & Crocs!', 'text-emerald-700');
}

function loadRandom3v3Preset() {
  resetBowl();
  const { cx, cy, R } = state.bowl;
  for (let i = 0; i < 3; i++) {
    const spA = speciesDB[Math.floor(Math.random() * speciesDB.length)];
    const atkA = ATTACK_DB[Math.floor(Math.random() * ATTACK_DB.length)];
    const defA = DEFENSE_DB[Math.floor(Math.random() * DEFENSE_DB.length)];
    createSphish({ team: 'A', speciesId: spA.id, attackId: atkA.id, defenseId: defA.id, x: cx - R * 0.45, y: cy - 40 + i * 60, shapeRadii: DEFAULT_SPHERE_RADII, shapeKey: 'sphere' });

    const spB = speciesDB[Math.floor(Math.random() * speciesDB.length)];
    const atkB = ATTACK_DB[Math.floor(Math.random() * ATTACK_DB.length)];
    const defB = DEFENSE_DB[Math.floor(Math.random() * DEFENSE_DB.length)];
    createSphish({ team: 'B', speciesId: spB.id, attackId: atkB.id, defenseId: defB.id, x: cx + R * 0.45, y: cy - 40 + i * 60, shapeRadii: DEFAULT_SPHERE_RADII, shapeKey: 'sphere' });
  }
  spawnWildPrey();
  spawnWildPrey();
  addLog('🎲 Spawned Random 3v3 Match!', 'text-indigo-600');
}

function finishMatch() {
  state.phase = 'FINISHED';
  const teamA = state.creatures.filter(c => c.team === 'A');
  const teamB = state.creatures.filter(c => c.team === 'B');
  const hpA = Math.round(teamA.reduce((s, c) => s + c.hp, 0));
  const hpB = Math.round(teamB.reduce((s, c) => s + c.hp, 0));

  let title = "It's a Draw!";
  if (teamA.length > teamB.length || (teamA.length === teamB.length && hpA > hpB)) title = '🔵 Team A Wins!';
  else if (teamB.length > teamA.length || (teamB.length === teamA.length && hpB > hpA)) title = '🔴 Team B Wins!';

  document.getElementById('winnerTitle').textContent = title;
  document.getElementById('winnerSub').textContent = `Team A: ${teamA.length} alive (${hpA} HP)  •  Team B: ${teamB.length} alive (${hpB} HP)`;
  document.getElementById('winnerOverlay').classList.remove('hidden');
  addLog(`🏆 Match Finished — ${title}`, 'text-indigo-700 font-extrabold');
}

function render() {
  ctx.clearRect(0, 0, state.width, state.height);
  drawBowlBack(ctx, state);

  for (const b of state.bubbles) {
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fillStyle = b.isDrain ? 'rgba(14, 165, 233, 0.45)' : 'rgba(255, 255, 255, 0.72)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.6)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  for (const c of state.creatures) renderer.drawSphish(ctx, c);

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
  updateSimulation(state, dt, { addLog, spawnWildPrey, finishMatch });
  render();
  requestAnimationFrame(loop);
}

canvas.addEventListener('click', (e) => {
  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  if (y >= getWaterSurfaceY(state) && y <= state.bowl.bottomY && Math.abs(x - state.bowl.cx) <= getBowlHalfWidthAtY(state.bowl, y)) {
    spawnTapBubbles(x, y);
  }
});

window.addEventListener('resize', () => updateBowlGeometry(state, canvas, ctx, wrapper));

async function boot() {
  updateBowlGeometry(state, canvas, ctx, wrapper);
  try {
    const loaded = await loadAllAnimals();
    const normalized = loaded.map(normalizeSpecies);
    speciesDB = [...normalized, ...FALLBACK_SPECIES];
  } catch (err) {
    console.warn('Could not load card/manifest.js, using fallback species:', err);
  }

  initUI(state, { speciesDB, attackDB: ATTACK_DB, defenseDB: DEFENSE_DB }, {
    createSphish,
    resetBowl,
    loadQuietTankPreset,
    loadRandom3v3Preset,
    tapRandom: () => spawnTapBubbles(state.bowl.cx + (Math.random() - 0.5) * 120, getWaterSurfaceY(state) + 60)
  });

  // Wire up Dual-Circle Shape Editor
  const shapeCanvas = document.getElementById('shapeCanvas');
  if (shapeCanvas) {
    const editor = new ShapeEditor(shapeCanvas, renderer, (radii, key) => {
      state.selectedShapeRadii = radii;
      state.selectedShapeKey = key;
    });

    const selSp = document.getElementById('selectSpecies');
    const syncPreview = () => {
      const sp = speciesDB.find(s => s.id === selSp.value) || speciesDB[0];
      editor.setPreview(sp, state.selectedColor);
    };

    selSp.addEventListener('change', syncPreview);
    document.getElementById('swatchContainer')?.addEventListener('click', syncPreview);
    document.getElementById('btnDefaultColor')?.addEventListener('click', syncPreview);
    document.getElementById('btnRandomize')?.addEventListener('click', syncPreview);
    document.querySelectorAll('.shape-preset').forEach(btn => {
      btn.addEventListener('click', () => editor.setPreset(btn.dataset.shape));
    });
    document.getElementById('btnSmoothShape')?.addEventListener('click', () => editor.smooth());

    syncPreview();
  }

  loadQuietTankPreset();
  requestAnimationFrame(loop);
}

boot();
