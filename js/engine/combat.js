// File: js/engine/combat.js
// Summary: Active-only top-down arena combat engine with 3-2-1-FIGHT countdown,
//          elimination win condition, hit-stop, comic VFX, Web Audio SFX,
//          and zero passive/idle units.

import { constrainToBowl, getArenaHalfHeightAtX } from './fish_bowl.js';
import { playSfx } from './sfx.js';
export { INSTINCT_DB } from '../../card/instinct/index.js';

export const MAX_SPHISH_PER_TEAM = 8; // Free sandbox deployment cap per side
export const COUNTDOWN_SECONDS = 3.0;

const PUFFER_BOUNCE_SPEED = 270;

export function canSpawnOnTeam(state, team) {
  const count = state.creatures.filter(c => c.team === team && c.hp > 0).length;
  return count < MAX_SPHISH_PER_TEAM;
}

export function getTeamTotalHp(state, team) {
  return state.creatures
    .filter(c => c.team === team && c.hp > 0)
    .reduce((sum, c) => sum + c.hp, 0);
}

export function getActiveInstinctId(c) {
  if (c.instinct && c.instinct.id && c.instinct.id !== 'natural') {
    return c.instinct.id;
  }
  return (c.species.animal || '').toLowerCase();
}

export function spawnEffect(state, type, x, y, opts = {}) {
  state.effects.push({
    type,
    x,
    y,
    life: opts.life || 0.45,
    maxLife: opts.life || 0.45,
    color: opts.color || '#38bdf8',
    radius: opts.radius || 24,
    text: opts.text || '',
    angle: opts.angle || 0
  });
}

function setEmote(c, symbol, dur = 0.85) {
  if (!c) return;
  c.emote = symbol;
  c.emoteTimer = dur;
}

function triggerHitStop(state, dur = 0.045) {
  state.hitStopTimer = Math.max(state.hitStopTimer || 0, dur);
}

function angleDiff(a, b) {
  return Math.atan2(Math.sin(a - b), Math.cos(a - b));
}

function ensureWarriorFields(c) {
  if (c.slitherPhase === undefined) c.slitherPhase = Math.random() * Math.PI * 2;
  if (c.chargeMeter === undefined) c.chargeMeter = 0;
  if (c.hitFlash === undefined) c.hitFlash = 0;
  if (c.cdRate === undefined) c.cdRate = 1.0;
  if (c.emote === undefined) c.emote = '';
  if (c.emoteTimer === undefined) c.emoteTimer = 0;

  if (c.skillCd === undefined) c.skillCd = 0;
  if (c.atkCd === undefined) c.atkCd = 0;
  if (c.quillCd === undefined) c.quillCd = 0;
  if (c.puffCd === undefined) c.puffCd = 0;
  if (c.evadeCd === undefined) c.evadeCd = 0;
  if (c.backoffTimer === undefined) c.backoffTimer = 0;
  if (c.slowTimer === undefined) c.slowTimer = 0;
  if (c.venomTimer === undefined) c.venomTimer = 0;
  if (c.venomDps === undefined) c.venomDps = 0;
  if (c.stunTimer === undefined) c.stunTimer = 0;
  if (c.pctPoisonTimer === undefined) c.pctPoisonTimer = 0;
  if (c.pctPoisonDps === undefined) c.pctPoisonDps = 0;

  // Mantis grapple
  if (c.grappleTargetId === undefined) c.grappleTargetId = null;
  if (c.grappleTimer === undefined) c.grappleTimer = 0;
  if (c.grappleTickTimer === undefined) c.grappleTickTimer = 0;
  if (c.grabbedById === undefined) c.grabbedById = null;

  // Crocodile death roll
  if (c.deathRollTargetId === undefined) c.deathRollTargetId = null;
  if (c.deathRollTimer === undefined) c.deathRollTimer = 0;
  if (c.deathRollTickTimer === undefined) c.deathRollTickTimer = 0;

  // Deer diver / rear kick
  if (c.deerChargeTimer === undefined) c.deerChargeTimer = 0;
  if (c.deerChargeAng === undefined) c.deerChargeAng = c.angle || 0;
  if (c.deerChargeCd === undefined) c.deerChargeCd = 0;
  if (c.deerChargeHitCd === undefined) c.deerChargeHitCd = 0;
  if (c.rearKickCd === undefined) c.rearKickCd = 0;

  // Pufferfish ricochet
  if (c.pufferBouncing === undefined) c.pufferBouncing = false;
  if (c.pufferBouncesLeft === undefined) c.pufferBouncesLeft = 0;
  if (c.pufferWallCd === undefined) c.pufferWallCd = 0;
  if (c.pufferHitMap === undefined) c.pufferHitMap = {};

  // Bee strafe / last-stand
  if (c.beeStrafeSign === undefined) c.beeStrafeSign = Math.random() < 0.5 ? 1 : -1;
  if (c.beeLowHpCd === undefined) c.beeLowHpCd = 0;
}

function isUnstoppable(c) {
  return getActiveInstinctId(c) === 'deer' && c.deerChargeTimer > 0;
}

function isNonFrontAttack(target, hitAngleFromTarget) {
  const safeHalf = target.species.frontSafeHalfAngle ?? (Math.PI / 4);
  return Math.abs(angleDiff(hitAngleFromTarget, target.angle)) > safeHalf;
}

function releaseHoldBy(state, holder, applyMantisCd = false) {
  if (holder.grappleTargetId) {
    const victim = state.creatures.find(o => o.id === holder.grappleTargetId);
    if (victim && victim.grabbedById === holder.id) victim.grabbedById = null;
    holder.grappleTargetId = null;
    holder.grappleTimer = 0;
    if (applyMantisCd) holder.skillCd = 8.5;
  }
  if (holder.deathRollTargetId) {
    const victim = state.creatures.find(o => o.id === holder.deathRollTargetId);
    if (victim && victim.grabbedById === holder.id) victim.grabbedById = null;
    holder.deathRollTargetId = null;
    holder.deathRollTimer = 0;
  }
}

function releaseAnyHolderOf(state, victim) {
  if (!victim.grabbedById) return;
  const holder = state.creatures.find(o => o.id === victim.grabbedById);
  victim.grabbedById = null;
  if (!holder) return;
  if (holder.grappleTargetId === victim.id) {
    holder.grappleTargetId = null;
    holder.grappleTimer = 0;
    holder.skillCd = 8.5;
  }
  if (holder.deathRollTargetId === victim.id) {
    holder.deathRollTargetId = null;
    holder.deathRollTimer = 0;
  }
}

// ============================================================================
// DAMAGE & REACTION PIPELINE
// ============================================================================

export function applyDamage(state, addLog, attacker, target, opts = {}) {
  if (!target || target.hp <= 0) return 0;
  ensureWarriorFields(target);
  if (attacker) ensureWarriorFields(attacker);

  // Poison immunity (e.g. Desert Hedgehog)
  if (opts.isPoison && target.species.poisonImmune) {
    if (!opts.silentImmune) {
      spawnEffect(state, 'text', target.x, target.y - target.radius - 10, {
        text: '🛡️ IMMUNE', color: '#0284c7', life: 0.65
      });
    }
    return 0;
  }

  // Mouse-Deer evasion
  if (!opts.isDoT && !opts.unavoidable && getActiveInstinctId(target) === 'deer' && target.species.evadeChance > 0) {
    if (Math.random() < target.species.evadeChance) {
      playSfx('evade');
      setEmote(target, '💨', 0.7);
      spawnEffect(state, 'text', target.x, target.y - target.radius - 12, {
        text: '💨 EVADE!', color: '#0284c7', life: 0.65
      });
      return 0;
    }
  }

  const targetInstinct = getActiveInstinctId(target);
  const attackerInstinct = attacker ? getActiveInstinctId(attacker) : null;

  let dmg = opts.dmg ?? 0;
  if (!opts.isDoT && attacker && attackerInstinct === 'shark' && attacker.frenzyActive) {
    dmg *= 1 + (attacker.species.frenzyBonus || 0.25);
  }

  // Ox Stampede Gore bonus on contact
  let kb = opts.kb ?? 45;
  if (!opts.isDoT && attacker && attackerInstinct === 'ox' && attacker.chargeMeter >= 0.85) {
    dmg += attacker.species.chargeDmg || 30;
    kb += attacker.species.chargeKb || 165;
    attacker.chargeMeter = 0;
    triggerHitStop(state, 0.055);
    spawnEffect(state, 'ring', target.x, target.y, { color: '#f59e0b', radius: target.radius + 22, life: 0.42 });
    spawnEffect(state, 'text', target.x, target.y - target.radius - 18, { text: '💥 GORE!', color: '#d97706', life: 0.8 });
    addLog(`🐂 ${attacker.species.name} smashed ${target.species.name} with Stampede Gore!`, 'text-amber-700');
  }

  // Damage Reduction
  if (!opts.bypassDr && !opts.isDoT) {
    let dr = target.species.dr ?? (targetInstinct === 'crocodile' ? 0.12 : 0);
    if (targetInstinct === 'ox' && target.chargeMeter >= 0.85 && attacker) {
      const toAtk = Math.atan2(attacker.y - target.y, attacker.x - target.x);
      if (Math.abs(angleDiff(toAtk, target.angle)) < Math.PI * 0.5) dr += 0.25;
    }
    dmg = Math.max(1, Math.round(dmg * (1 - Math.min(0.75, dr))));
  } else if (!opts.isDoT) {
    dmg = Math.max(1, Math.round(dmg));
  }

  const applied = Math.min(target.hp, dmg);
  target.hp -= applied;

  if (!opts.isDoT) {
    target.hitFlash = 0.20;
    target.stealthed = false;

    const ix = attacker ? (attacker.x + target.x) * 0.5 : target.x;
    const iy = attacker ? (attacker.y + target.y) * 0.5 : target.y;
    spawnEffect(state, 'spark', ix, iy, {
      color: opts.sparkColor || '#facc15',
      radius: applied >= 45 ? 24 : 15,
      life: 0.25
    });
    spawnEffect(state, 'text', target.x + (Math.random() - 0.5) * 14, target.y - target.radius - 4, {
      text: `-${Math.round(applied)}`,
      color: opts.textColor || '#e11d48',
      life: 0.68
    });

    if (opts.sfx) playSfx(opts.sfx);
    else playSfx(applied >= 55 ? 'snap' : 'hit');

    if (applied >= 45) {
      triggerHitStop(state, 0.045);
      setEmote(target, '💦', 0.7);
    }
  }

  // Vulture Bee lifesteal
  if (!opts.isDoT && !opts.noLifesteal && attacker && attacker.hp > 0 && attacker.species.lifestealPct > 0 && applied > 0) {
    const heal = Math.round(applied * attacker.species.lifestealPct);
    const before = attacker.hp;
    attacker.hp = Math.min(attacker.maxHp, attacker.hp + heal);
    const gained = Math.round(attacker.hp - before);
    if (gained > 0) {
      spawnEffect(state, 'text', attacker.x, attacker.y - attacker.radius - 12, {
        text: `+${gained} 💚`, color: '#16a34a', life: 0.65
      });
    }
  }

  // Knockback
  if (!opts.isDoT && attacker && kb > 0 && !isUnstoppable(target)) {
    const ang = Math.atan2(target.y - attacker.y, target.x - attacker.x);
    const kbMult = target.species.kbMult || 1.0;
    target.vx += Math.cos(ang) * kb * kbMult;
    target.vy += Math.sin(ang) * kb * kbMult;
  }

  // Snake venom on hit
  if (!opts.isDoT && attacker && attackerInstinct === 'snake') {
    if (!target.species.poisonImmune) {
      const vDur = attacker.species.venomDur || 3.5;
      const vDps = attacker.species.venomDps || 11;
      target.venomTimer = Math.max(target.venomTimer, vDur);
      target.venomDps = Math.max(target.venomDps || 0, vDps);
      spawnEffect(state, 'text', target.x, target.y - target.radius - 16, { text: '☠️ VENOM', color: '#16a34a', life: 0.65 });
    }
    target.slowTimer = Math.max(target.slowTimer, attacker.species.constrict ? 2.5 : 1.4);
    attacker.backoffTimer = 0.55;
  }

  // On-Hit Defensive Reactions (if still alive & not held)
  if (!opts.isDoT && !opts.noCounter && target.hp > 0 && attacker && attacker.hp > 0 && !target.grabbedById) {
    const hitAngle = Math.atan2(attacker.y - target.y, attacker.x - target.x);

    // Hedgehog directional back/side quills
    if (targetInstinct === 'hedgehog' && target.quillCd <= 0 && isNonFrontAttack(target, hitAngle)) {
      triggerHedgehogQuills(state, addLog, target, attacker);
    }

    // Pufferfish ricochet counter
    if (targetInstinct === 'pufferfish' && !target.pufferBouncing && target.puffCd <= 0) {
      triggerPufferBounce(state, target, attacker);
    }

    // Deer Rear-Leg Kick counter when flanked or cornered
    if (targetInstinct === 'deer' && target.rearKickCd <= 0 && Math.hypot(attacker.x - target.x, attacker.y - target.y) <= target.radius + attacker.radius + 26) {
      target.rearKickCd = 5.5;
      setEmote(target, '💢', 0.8);
      spawnEffect(state, 'text', target.x, target.y - target.radius - 14, { text: '🦌 REAR KICK!', color: '#b45309', life: 0.7 });
      applyDamage(state, addLog, target, attacker, {
        dmg: 36,
        kb: 170,
        noCounter: true,
        sfx: 'snap',
        sparkColor: '#fb923c'
      });
    }

    // Shiba Inu agile side-step
    if (targetInstinct === 'dog' && target.species.packRole === 'agile' && target.evadeCd <= 0) {
      target.evadeCd = 3.5;
      const sideAng = target.angle + (Math.random() < 0.5 ? Math.PI / 2 : -Math.PI / 2);
      target.vx += Math.cos(sideAng) * 145;
      target.vy += Math.sin(sideAng) * 145;
      playSfx('evade');
      spawnEffect(state, 'text', target.x, target.y - target.radius - 14, { text: '💨 STEP', color: '#ea580c', life: 0.55 });
    }
  }

  if (target.hp <= 0) {
    target.hp = 0;
    handleKO(state, addLog, target, attacker);
  }
  return applied;
}

function triggerHedgehogQuills(state, addLog, hedgehog, offender) {
  hedgehog.quillCd = 6.0;
  const qDmg = hedgehog.species.quillDmg ?? 45;
  const qKb = hedgehog.species.quillKb ?? 135;

  setEmote(hedgehog, '😈', 0.8);
  spawnEffect(state, 'quills', hedgehog.x, hedgehog.y, { color: '#f97316', radius: hedgehog.radius + 22, life: 0.34 });
  applyDamage(state, addLog, hedgehog, offender, {
    dmg: qDmg,
    kb: qKb,
    textColor: '#ea580c',
    sparkColor: '#fb923c',
    noCounter: true,
    noLifesteal: true,
    sfx: 'quills'
  });
  addLog(`🦔 ${hedgehog.species.name}'s quills punished ${offender.species.name} for ${qDmg} dmg!`, 'text-stone-700');
}

function triggerPufferBounce(state, target, attacker) {
  const launchAng = attacker
    ? Math.atan2(target.y - attacker.y, target.x - attacker.x)
    : Math.random() * Math.PI * 2;

  target.pufferBouncing = true;
  target.pufferBouncesLeft = target.species.bounceCount ?? 3;
  target.pufferWallCd = 0.14;
  target.pufferHitMap = {};
  target.puffedTimer = 5.0;
  target.puffCd = 10.0;
  target.vx = Math.cos(launchAng) * PUFFER_BOUNCE_SPEED;
  target.vy = Math.sin(launchAng) * PUFFER_BOUNCE_SPEED;

  playSfx('boing');
  setEmote(target, '❗', 0.75);
  spawnEffect(state, 'ring', target.x, target.y, { color: '#eab308', radius: target.radius * 2.0, life: 0.4 });
  spawnEffect(state, 'text', target.x, target.y - target.radius - 14, { text: '🎈 BOUNCE!', color: '#ca8a04', life: 0.7 });
}

function applyPufferBounceHit(state, addLog, puffer, other, nx, ny) {
  const now = state.elapsed;
  if (now - (puffer.pufferHitMap[other.id] ?? -99) < 0.25) return;
  puffer.pufferHitMap[other.id] = now;

  puffer.vx = -nx * PUFFER_BOUNCE_SPEED;
  puffer.vy = -ny * PUFFER_BOUNCE_SPEED;
  puffer.pufferBouncesLeft -= 1;

  playSfx('boing');
  spawnEffect(state, 'spark', (puffer.x + other.x) * 0.5, (puffer.y + other.y) * 0.5, { color: '#c084fc', radius: 18, life: 0.28 });

  if (other.team !== puffer.team && other.hp > 0) {
    applyDamage(state, addLog, puffer, other, { dmg: 22, kb: puffer.species.bounceKnockback || 95, noCounter: true, sfx: 'boing' });
    if (other.hp > 0 && !other.species.poisonImmune) {
      const pct = puffer.species.poisonMaxHpPct ?? 0.15;
      const dur = puffer.species.poisonDur ?? 8.0;
      other.pctPoisonTimer = dur;
      other.pctPoisonDps = Math.max(other.pctPoisonDps || 0, (other.maxHp * pct) / dur);
      setEmote(other, '🤢', 0.9);
      spawnEffect(state, 'text', other.x, other.y - other.radius - 14, { text: '☠️ TOXIN!', color: '#7e22ce', life: 0.8 });
    }
  }

  if (puffer.pufferBouncesLeft <= 0) {
    puffer.pufferBouncing = false;
    puffer.puffedTimer = Math.min(puffer.puffedTimer, 0.7);
  }
}

function handlePufferWallBounce(state, c) {
  if (!c.pufferBouncing) return;
  const { cy, leftX, rightX } = state.bowl;
  const pad = c.radius + 4;
  let bounced = false;

  if (c.x <= leftX + pad && c.vx < 0) {
    c.x = leftX + pad; c.vx = Math.abs(c.vx); bounced = true;
  } else if (c.x >= rightX - pad && c.vx > 0) {
    c.x = rightX - pad; c.vx = -Math.abs(c.vx); bounced = true;
  }

  const maxHalfH = Math.max(4, getArenaHalfHeightAtX(state.bowl, c.x) - pad);
  if (c.y <= cy - maxHalfH && c.vy < 0) {
    c.y = cy - maxHalfH; c.vy = Math.abs(c.vy); bounced = true;
  } else if (c.y >= cy + maxHalfH && c.vy > 0) {
    c.y = cy + maxHalfH; c.vy = -Math.abs(c.vy); bounced = true;
  }

  if (bounced) {
    const spd = Math.hypot(c.vx, c.vy) || 1;
    c.vx = (c.vx / spd) * PUFFER_BOUNCE_SPEED;
    c.vy = (c.vy / spd) * PUFFER_BOUNCE_SPEED;
    if (c.pufferWallCd <= 0) {
      c.pufferWallCd = 0.15;
      c.pufferBouncesLeft -= 1;
      playSfx('boing');
      spawnEffect(state, 'ring', c.x, c.y, { color: '#eab308', radius: c.radius + 8, life: 0.25 });
      if (c.pufferBouncesLeft <= 0) {
        c.pufferBouncing = false;
        c.puffedTimer = Math.min(c.puffedTimer, 0.7);
      }
    }
  }
}

export function handleKO(state, addLog, victim, killer) {
  releaseHoldBy(state, victim, false);
  releaseAnyHolderOf(state, victim);
  playSfx('ko');
  triggerHitStop(state, 0.065);
  spawnEffect(state, 'ring', victim.x, victim.y, { color: '#f43f5e', radius: victim.radius * 2.2, life: 0.55 });
  spawnEffect(state, 'spark', victim.x, victim.y, { color: '#fb7185', radius: 32, life: 0.35 });

  if (killer && killer.id !== victim.id) {
    setEmote(killer, '😆', 1.1);
    addLog(`💥 ${killer.species.name} KO'd ${victim.species.name}!`, 'text-rose-600 font-bold');
  } else {
    addLog(`💥 ${victim.species.name} was KO'd!`, 'text-rose-600 font-bold');
  }
}

// ============================================================================
// MAIN SIMULATION TICK (SETUP -> COUNTDOWN 3-2-1 -> FIGHT -> ELIMINATION)
// ============================================================================

export function updateSimulation(state, dt, callbacks) {
  const { addLog, finishMatch } = callbacks;

  // Always tick visual effects
  for (let i = state.effects.length - 1; i >= 0; i--) {
    state.effects[i].life -= dt;
    if (state.effects[i].life <= 0) state.effects.splice(i, 1);
  }

  if (state.phase === 'SETUP' || state.phase === 'FINISHED' || state.paused) return;

  // 3, 2, 1, FIGHT! Countdown
  if (state.phase === 'COUNTDOWN') {
    const prevInt = Math.ceil(state.countdownTimer);
    state.countdownTimer = Math.max(0, state.countdownTimer - dt);
    const nextInt = Math.ceil(state.countdownTimer);

    if (nextInt > 0 && nextInt < prevInt) {
      playSfx('count');
    }
    if (state.countdownTimer <= 0) {
      state.phase = 'FIGHT';
      state.fightBannerTimer = 0.85;
      playSfx('fight');
      addLog('⚔️ FIGHT! Battle until one team is eliminated!', 'text-emerald-700 font-extrabold');
    }
    return;
  }

  if (state.fightBannerTimer > 0) {
    state.fightBannerTimer = Math.max(0, state.fightBannerTimer - dt);
  }

  // Real-time micro hit-stop on heavy impacts
  if (state.hitStopTimer > 0) {
    state.hitStopTimer = Math.max(0, state.hitStopTimer - dt);
    return;
  }

  const stepDt = dt * state.speedMult;
  state.elapsed += stepDt;

  // Japanese Honeybee non-stacking teammate cooldown aura
  for (const c of state.creatures) {
    if (c.hp <= 0) continue;
    ensureWarriorFields(c);
    c.cdRate = 1.0;
    for (const ally of state.creatures) {
      if (ally.id === c.id || ally.team !== c.team || ally.hp <= 0) continue;
      if (ally.species.teammateCdRate > 1.0) {
        const auraR = ally.species.auraRange ?? 135;
        if (Math.hypot(ally.x - c.x, ally.y - c.y) <= auraR) {
          c.cdRate = Math.max(c.cdRate, ally.species.teammateCdRate);
        }
      }
    }
  }

  for (const c of state.creatures) {
    if (c.hp <= 0) continue;
    const cdDt = stepDt * c.cdRate;

    if (c.hitFlash > 0) c.hitFlash -= stepDt;
    if (c.swingAnim > 0) c.swingAnim -= stepDt;
    if (c.emoteTimer > 0) c.emoteTimer -= stepDt;
    if (c.pufferWallCd > 0) c.pufferWallCd -= stepDt;
    if (c.puffedTimer > 0) c.puffedTimer -= stepDt;
    if (c.slowTimer > 0) c.slowTimer -= stepDt;
    if (c.backoffTimer > 0) c.backoffTimer -= stepDt;
    if (c.stunTimer > 0) c.stunTimer = Math.max(0, c.stunTimer - stepDt);
    if (c.deerChargeHitCd > 0) c.deerChargeHitCd = Math.max(0, c.deerChargeHitCd - stepDt);

    if (c.atkCd > 0) c.atkCd = Math.max(0, c.atkCd - cdDt);
    if (c.skillCd > 0) c.skillCd = Math.max(0, c.skillCd - cdDt);
    if (c.puffCd > 0) c.puffCd = Math.max(0, c.puffCd - cdDt);
    if (c.quillCd > 0) c.quillCd = Math.max(0, c.quillCd - cdDt);
    if (c.evadeCd > 0) c.evadeCd = Math.max(0, c.evadeCd - cdDt);
    if (c.deerChargeCd > 0) c.deerChargeCd = Math.max(0, c.deerChargeCd - cdDt);
    if (c.rearKickCd > 0) c.rearKickCd = Math.max(0, c.rearKickCd - cdDt);
    if (c.beeLowHpCd > 0) c.beeLowHpCd = Math.max(0, c.beeLowHpCd - cdDt);

    // Poison / Venom DoT
    if (c.venomTimer > 0) {
      c.venomTimer -= stepDt;
      applyDamage(state, addLog, null, c, { dmg: (c.venomDps || 10) * stepDt, isDoT: true, isPoison: true, silentImmune: true });
      if (c.hp <= 0) continue;
    }
    if (c.pctPoisonTimer > 0) {
      c.pctPoisonTimer -= stepDt;
      applyDamage(state, addLog, null, c, { dmg: (c.pctPoisonDps || 0) * stepDt, isDoT: true, isPoison: true, silentImmune: true });
      if (c.hp <= 0) continue;
    }

    c.radius = (c.puffedTimer > 0 || c.pufferBouncing) ? c.baseRadius * 1.42 : c.baseRadius;

    // Held by Mantis / Croc
    if (c.grabbedById) {
      const holder = state.creatures.find(o => o.id === c.grabbedById && o.hp > 0);
      if (!holder) c.grabbedById = null;
      else {
        c.vx = 0; c.vy = 0;
        c.statusTag = '😣 Held';
        continue;
      }
    }

    // Brandt's Hedgehog proximity quills (non-front)
    if (getActiveInstinctId(c) === 'hedgehog' && c.species.quillTrigger === 'proximity_non_front') {
      if (c.quillCd <= 0 && c.stunTimer <= 0) {
        const proxExtra = c.species.proxDefRange ?? 28;
        for (const foe of state.creatures) {
          if (foe.team === c.team || foe.hp <= 0) continue;
          if (Math.hypot(foe.x - c.x, foe.y - c.y) <= c.radius + foe.radius + proxExtra) {
            const angFromH = Math.atan2(foe.y - c.y, foe.x - c.x);
            if (isNonFrontAttack(c, angFromH)) {
              triggerHedgehogQuills(state, addLog, c, foe);
              break;
            }
          }
        }
      }
    }

    if (c.pufferBouncing) {
      c.statusTag = `🎈 Bounce (${c.pufferBouncesLeft})`;
    } else if (c.stunTimer > 0) {
      releaseHoldBy(state, c, true);
      c.statusTag = '💫 Stunned';
      c.vx *= 0.84; c.vy *= 0.84;
    } else {
      runWarriorAI(state, addLog, c, stepDt);
    }

    c.x += c.vx * stepDt;
    c.y += c.vy * stepDt;

    if (c.pufferBouncing) {
      handlePufferWallBounce(state, c);
    } else {
      const drag = 0.88;
      c.vx *= Math.pow(drag, stepDt * 60);
      c.vy *= Math.pow(drag, stepDt * 60);
    }

    constrainToBowl(state, c);
  }

  // Soft circle separation + physical charge/bounce collisions
  for (let i = 0; i < state.creatures.length; i++) {
    const a = state.creatures[i];
    if (a.hp <= 0) continue;
    for (let j = i + 1; j < state.creatures.length; j++) {
      const b = state.creatures[j];
      if (b.hp <= 0) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const dist = Math.hypot(dx, dy) || 0.01;
      const minDist = a.radius + b.radius;
      if (dist < minDist) {
        const overlap = (minDist - dist) * 0.5;
        const nx = dx / dist, ny = dy / dist;
        if (!a.grabbedById) { a.x -= nx * overlap; a.y -= ny * overlap; }
        if (!b.grabbedById) { b.x += nx * overlap; b.y += ny * overlap; }

        const instA = getActiveInstinctId(a);
        const instB = getActiveInstinctId(b);

        if (a.pufferBouncing && b.hp > 0) applyPufferBounceHit(state, addLog, a, b, nx, ny);
        if (b.pufferBouncing && a.hp > 0) applyPufferBounceHit(state, addLog, b, a, -nx, -ny);

        if (a.team !== b.team) {
          if (a.hp > 0 && b.hp > 0 && instA === 'deer' && a.deerChargeTimer > 0 && a.deerChargeHitCd <= 0) {
            a.deerChargeHitCd = 0.6;
            applyDamage(state, addLog, a, b, { dmg: 32, kb: 95, sfx: 'charge', sparkColor: '#f59e0b' });
          }
          if (a.hp > 0 && b.hp > 0 && instB === 'deer' && b.deerChargeTimer > 0 && b.deerChargeHitCd <= 0) {
            b.deerChargeHitCd = 0.6;
            applyDamage(state, addLog, b, a, { dmg: 32, kb: 95, sfx: 'charge', sparkColor: '#f59e0b' });
          }
          if (a.hp > 0 && b.hp > 0 && instA === 'ox' && a.chargeMeter >= 0.85) {
            applyDamage(state, addLog, a, b, { dmg: a.species.biteDmg || 42, kb: 50 });
          }
          if (a.hp > 0 && b.hp > 0 && instB === 'ox' && b.chargeMeter >= 0.85) {
            applyDamage(state, addLog, b, a, { dmg: b.species.biteDmg || 42, kb: 50 });
          }
        }
      }
    }
  }

  state.creatures = state.creatures.filter(c => c.hp > 0);

  // Check elimination win condition
  const aliveA = state.creatures.filter(c => c.team === 'A').length;
  const aliveB = state.creatures.filter(c => c.team === 'B').length;
  if (aliveA === 0 || aliveB === 0) {
    finishMatch();
  }
}

// ============================================================================
// ACTIVE-ONLY WARRIOR AI (EVERY UNIT CLOSES IN & FIGHTS)
// ============================================================================

function runWarriorAI(state, addLog, c, dt) {
  const instinct = getActiveInstinctId(c);
  let speed = (c.species.speed || 65) * 1.15;
  let turnMult = 1.1;

  if (c.slowTimer > 0) speed *= 0.62;
  else if (c.venomTimer > 0) speed *= 0.78;

  const nearest = findNearestEnemy(state, c);
  if (!nearest) {
    c.statusTag = '🏆 Victory';
    return;
  }

  // --- 1. MANTIS: Rapid Scythe Rush + Grapple Lockdown Skill ---
  if (instinct === 'mantis') {
    if (c.grappleTargetId) {
      const victim = state.creatures.find(o => o.id === c.grappleTargetId && o.hp > 0);
      if (!victim) { releaseHoldBy(state, c, true); return; }

      c.statusTag = `🌿 Lock (${c.grappleTimer.toFixed(1)}s)`;
      c.vx *= 0.70; c.vy *= 0.70;
      const holdDist = c.radius + victim.radius + 4;
      victim.x = c.x + Math.cos(c.angle) * holdDist;
      victim.y = c.y + Math.sin(c.angle) * holdDist;
      victim.vx = 0; victim.vy = 0;
      victim.grabbedById = c.id;

      c.grappleTickTimer -= dt;
      if (c.grappleTickTimer <= 0) {
        c.grappleTickTimer = 0.85;
        c.swingAnim = 0.26;
        spawnEffect(state, 'chomp', (c.x + victim.x) * 0.5, (c.y + victim.y) * 0.5, {
          color: '#fef08a', radius: 16, angle: c.angle, life: 0.22
        });
        applyDamage(state, addLog, c, victim, { dmg: 18, kb: 0, sfx: 'chomp', sparkColor: '#bef264' });
      }

      c.grappleTimer -= dt;
      if (victim.hp <= 0 || c.grappleTimer <= 0) releaseHoldBy(state, c, true);
      return;
    }

    const dist = Math.hypot(nearest.x - c.x, nearest.y - c.y);
    const angTo = Math.atan2(nearest.y - c.y, nearest.x - c.x);
    const grabReach = (c.species.strikeRange ?? 50) + nearest.radius;

    // Trigger Grapple Lockdown when off cooldown and enemy is in front cone
    if (c.skillCd <= 0 && !nearest.grabbedById && !isUnstoppable(nearest) && dist <= grabReach && Math.abs(angleDiff(angTo, c.angle)) <= 0.65) {
      c.angle = angTo;
      c.grappleTargetId = nearest.id;
      c.grappleTimer = c.species.id === 'mantis_giant_asian' ? 5.0 : 3.8;
      c.grappleTickTimer = 0.35;
      nearest.grabbedById = c.id;
      c.statusTag = '🌿 LOCKED!';
      playSfx('chomp');
      setEmote(c, '😈', 0.9);
      setEmote(nearest, '💦', 0.9);
      return;
    }

    c.statusTag = '🌿 Slash';
    pursueAndAttack(state, addLog, c, nearest, speed * 1.08, dt, turnMult, { dmg: 26, cd: 1.05, kb: 32, sfx: 'chomp' });
    return;
  }

  // --- 2. CROCODILE: Armored March + Heavy Snap (Stun / Death Roll) ---
  if (instinct === 'crocodile') {
    if (c.deathRollTargetId) {
      const victim = state.creatures.find(o => o.id === c.deathRollTargetId && o.hp > 0);
      if (!victim) { releaseHoldBy(state, c, false); return; }
      const drSpec = c.species.deathRoll || { duration: 1.5, ticks: 3, tickDmg: 16, spinRate: 10.0 };
      c.statusTag = '🐊 ROLL!';
      c.vx *= 0.7; c.vy *= 0.7;
      c.angle += (drSpec.spinRate ?? 10.0) * dt;
      const holdDist = c.radius + victim.radius + 2;
      victim.x = c.x + Math.cos(c.angle) * holdDist;
      victim.y = c.y + Math.sin(c.angle) * holdDist;
      victim.vx = 0; victim.vy = 0;
      victim.grabbedById = c.id;

      c.deathRollTickTimer -= dt;
      if (c.deathRollTickTimer <= 0) {
        c.deathRollTickTimer = (drSpec.duration ?? 1.5) / (drSpec.ticks ?? 3);
        applyDamage(state, addLog, c, victim, { dmg: drSpec.tickDmg ?? 16, kb: 0, sfx: 'chomp' });
      }
      c.deathRollTimer -= dt;
      if (victim.hp <= 0 || c.deathRollTimer <= 0) releaseHoldBy(state, c, false);
      return;
    }

    const dist = Math.hypot(nearest.x - c.x, nearest.y - c.y);
    const angTo = Math.atan2(nearest.y - c.y, nearest.x - c.x);
    const snapReach = (c.species.snapRange ?? 42) + nearest.radius;

    if (c.skillCd <= 0 && dist <= snapReach && Math.abs(angleDiff(angTo, c.angle)) <= 0.9) {
      c.skillCd = 10.0;
      c.swingAnim = 0.34;
      c.vx += Math.cos(angTo) * 110;
      c.vy += Math.sin(angTo) * 110;
      c.statusTag = '🐊 SNAP!';
      spawnEffect(state, 'chomp', (c.x + nearest.x) * 0.5, (c.y + nearest.y) * 0.5, {
        color: '#ffffff', radius: 22, angle: angTo, life: 0.28
      });

      const applied = applyDamage(state, addLog, c, nearest, {
        dmg: c.species.snapDmg ?? 85,
        kb: c.species.deathRoll ? 0 : 75,
        sfx: 'snap'
      });

      if (applied > 0 && nearest.hp > 0 && !isUnstoppable(nearest)) {
        if (c.species.snapStunDur) {
          nearest.stunTimer = Math.max(nearest.stunTimer, c.species.snapStunDur);
          setEmote(nearest, '😵', c.species.snapStunDur);
          spawnEffect(state, 'text', nearest.x, nearest.y - nearest.radius - 14, {
            text: `💫 STUN ${c.species.snapStunDur}s`, color: '#d97706', life: 0.85
          });
        } else if (c.species.deathRoll && !nearest.grabbedById) {
          c.deathRollTargetId = nearest.id;
          c.deathRollTimer = c.species.deathRoll.duration ?? 1.5;
          c.deathRollTickTimer = 0.45;
          nearest.grabbedById = c.id;
        }
      }
      return;
    }

    c.statusTag = c.skillCd <= 0 ? '🐊 Stalk' : '🐊 Bite';
    pursueAndAttack(state, addLog, c, nearest, Math.max(46, speed * 1.1), dt, 0.85, { dmg: 34, cd: 1.5, kb: 45 });
    return;
  }

  // --- 3. DEER (STAG): Backline Diver (Targets Furthest Enemy) + Antler Charge + Rear Kick ---
  if (instinct === 'deer') {
    const furthest = findFurthestEnemy(state, c) || nearest;
    const target = furthest;

    if (c.deerChargeTimer > 0) {
      c.deerChargeTimer = Math.max(0, c.deerChargeTimer - dt);
      const angTo = Math.atan2(target.y - c.y, target.x - c.x);
      c.statusTag = '🦌 Charge!';
      steerTowardAngle(c, angTo, speed * 1.5, dt, 1.5);
      return;
    }

    if (c.deerChargeCd <= 0 && Math.hypot(target.x - c.x, target.y - c.y) > 95) {
      c.deerChargeTimer = 2.4;
      c.deerChargeCd = 7.5;
      playSfx('charge');
      setEmote(c, '❗', 0.7);
      spawnEffect(state, 'text', c.x, c.y - c.radius - 14, { text: '🦌 DIVE!', color: '#b45309', life: 0.65 });
      return;
    }

    c.statusTag = '🦌 Antler';
    pursueAndAttack(state, addLog, c, target, speed * 1.15, dt, 1.35, { dmg: c.species.biteDmg || 30, cd: 1.25, kb: 55 });
    return;
  }

  // --- 4. HEDGEHOG: Steady Melee Brawler + Spiked Sides/Back ---
  if (instinct === 'hedgehog') {
    c.statusTag = c.quillCd <= 0 ? '🦔 Spikes Ready' : '🦔 Ram';
    pursueAndAttack(state, addLog, c, nearest, speed, dt, 1.1, { dmg: 32, cd: 1.25, kb: 48 });
    return;
  }

  // --- 5. OX (BULL): Straight-Line Stampede Charge + Gore Impact ---
  if (instinct === 'ox') {
    const angTo = Math.atan2(nearest.y - c.y, nearest.x - c.x);
    if (Math.abs(angleDiff(angTo, c.angle)) < 0.70) {
      c.chargeMeter = Math.min(1, c.chargeMeter + dt / 1.8);
    } else {
      c.chargeMeter = Math.max(0, c.chargeMeter - dt * 0.5);
    }

    if (c.chargeMeter >= 0.85) {
      c.statusTag = '🐂 STAMPEDE!';
      pursueAndAttack(state, addLog, c, nearest, speed * 1.5, dt, 0.55, { dmg: c.species.biteDmg || 44, cd: 1.4, kb: 60 });
    } else {
      c.statusTag = '🐂 Charging...';
      pursueAndAttack(state, addLog, c, nearest, speed * 0.9, dt, 0.9, { dmg: c.species.biteDmg || 40, cd: 1.5, kb: 55 });
    }
    return;
  }

  // --- 6. PUFFERFISH: Aggressive Bumper + Pinball Toxin Ricochet ---
  if (instinct === 'pufferfish') {
    c.statusTag = c.puffCd <= 0 ? '🐡 Ready' : '🐡 Bump';
    pursueAndAttack(state, addLog, c, nearest, speed * 0.95, dt, 1.1, { dmg: 26, cd: 1.35, kb: 55 });
    return;
  }

  // --- 7. BEE: Fast Strafing Stinger + Last-Stand Dive ---
  if (instinct === 'bee') {
    const lowHp = !c.species.noLowHpSting && c.beeLowHpCd <= 0 && c.hp <= c.maxHp * 0.20;
    if (lowHp) {
      c.statusTag = '🐝 FINAL STING!';
      const dist = Math.hypot(nearest.x - c.x, nearest.y - c.y);
      const angTo = Math.atan2(nearest.y - c.y, nearest.x - c.x);
      steerTowardAngle(c, angTo, speed * 1.55, dt, 1.8);
      if (dist <= c.radius + nearest.radius + 14) {
        c.swingAnim = 0.28;
        const exactDmg = Math.max(35, Math.round(c.hp));
        applyDamage(state, addLog, c, nearest, { dmg: exactDmg, kb: 70, bypassDr: true, sfx: 'sting' });
        if (c.species.survivesLowHpSting) {
          c.beeLowHpCd = 5.0;
          c.backoffTimer = 0.65;
        } else {
          c.hp = 0;
          handleKO(state, addLog, c, null);
        }
      }
      return;
    }

    const strafeOffset = Math.sin(state.elapsed * 5 + c.id) * 0.45 * c.beeStrafeSign;
    c.statusTag = c.species.teammateCdRate > 1.0 ? '🐝 Aura Sting' : '🐝 Sting';
    pursueAndAttack(state, addLog, c, nearest, speed * 1.15, dt, 1.6, { dmg: 28, cd: 1.05, kb: 32, sfx: 'sting' }, strafeOffset);
    return;
  }

  // --- 8. DOG: Pack Hunter (Speed + CD Boost Near Allies) ---
  if (instinct === 'dog') {
    const allies = state.creatures.filter(o => o.id !== c.id && o.team === c.team && o.hp > 0 && Math.hypot(o.x - c.x, o.y - c.y) < 185);
    c.packBoost = allies.length > 0;
    const spd = c.packBoost ? speed * 1.18 : speed;
    const cd = (c.species.biteCd || 1.25) * (c.packBoost ? 0.85 : 1.0);
    c.statusTag = c.packBoost ? '🐾 Pack Bite' : '🐺 Hunt';
    pursueAndAttack(state, addLog, c, nearest, spd, dt, 1.35, { dmg: c.species.biteDmg || 36, cd, kb: 45 });
    return;
  }

  // --- 9. SNAKE: S-Wave Venom Striker ---
  if (instinct === 'snake') {
    if (c.backoffTimer > 0) {
      c.statusTag = '🐍 Coil';
      const away = Math.atan2(c.y - nearest.y, c.x - nearest.x);
      steerTowardAngle(c, away + Math.sin(state.elapsed * 8 + c.slitherPhase) * 0.4, speed * 0.9, dt, 1.3);
      return;
    }
    c.statusTag = '🐍 Venom';
    const slither = Math.sin(state.elapsed * 7 + c.slitherPhase) * 0.38;
    pursueAndAttack(state, addLog, c, nearest, speed * 1.05, dt, 1.3, { dmg: c.species.biteDmg || 34, cd: 1.25, kb: 35 }, slither);
    return;
  }

  // --- 10. SHARK: Relentless Blood Frenzy Chaser ---
  if (instinct === 'shark') {
    const wounded = state.creatures
      .filter(o => o.team !== c.team && o.hp > 0 && o.hp < o.maxHp * 0.80)
      .sort((a, b) => a.hp - b.hp);
    const target = wounded[0] || nearest;
    c.frenzyActive = wounded.length > 0;
    c.statusTag = c.frenzyActive ? '🦈 FRENZY!' : '🦈 Hunt';
    pursueAndAttack(state, addLog, c, target, speed * (c.frenzyActive ? 1.32 : 1.05), dt, 1.2, {
      dmg: c.species.biteDmg || 44, cd: 1.35, kb: 55
    });
    return;
  }

  // Fallback active melee
  c.statusTag = '⚔️ Fight';
  pursueAndAttack(state, addLog, c, nearest, speed, dt, turnMult, { dmg: 30, cd: 1.3, kb: 45 });
}

function pursueAndAttack(state, addLog, c, target, speed, dt, turnMult, atkOpts, angleOffset = 0) {
  const dist = Math.hypot(target.x - c.x, target.y - c.y);
  const desiredAng = Math.atan2(target.y - c.y, target.x - c.x) + angleOffset;
  const idealDist = c.radius + target.radius + 6;
  const reach = (c.species.biteRange || 38) + target.radius;

  if (dist > idealDist) steerTowardAngle(c, desiredAng, speed, dt, turnMult);
  else rotateToward(c, desiredAng, (c.species.turnRate || 2.5) * turnMult * dt);

  if (dist <= reach && c.atkCd <= 0) {
    c.atkCd = atkOpts.cd ?? (c.species.biteCd || 1.3);
    c.swingAnim = 0.26;
    spawnEffect(state, 'slash', c.x, c.y, { color: c.color, radius: reach * 0.65, angle: c.angle, life: 0.22 });
    applyDamage(state, addLog, c, target, {
      dmg: atkOpts.dmg ?? (c.species.biteDmg || 30),
      kb: atkOpts.kb ?? 45,
      sfx: atkOpts.sfx
    });
  }
}

function findNearestEnemy(state, c) {
  let best = null, bestDist = Infinity;
  for (const o of state.creatures) {
    if (o.id === c.id || o.team === c.team || o.hp <= 0) continue;
    const d = Math.hypot(o.x - c.x, o.y - c.y);
    if (d < bestDist) { bestDist = d; best = o; }
  }
  return best;
}

function findFurthestEnemy(state, c) {
  let best = null, bestDist = -1;
  for (const o of state.creatures) {
    if (o.id === c.id || o.team === c.team || o.hp <= 0) continue;
    const d = Math.hypot(o.x - c.x, o.y - c.y);
    if (d > bestDist) { bestDist = d; best = o; }
  }
  return best;
}

function rotateToward(c, targetAng, maxStep) {
  const diff = angleDiff(targetAng, c.angle);
  c.angle = Math.abs(diff) <= maxStep ? targetAng : c.angle + Math.sign(diff) * maxStep;
}

function steerTowardAngle(c, targetAng, speed, dt, turnMult = 1.0) {
  rotateToward(c, targetAng, (c.species.turnRate || 2.5) * turnMult * dt);
  c.vx += Math.cos(c.angle) * speed * 3.6 * dt;
  c.vy += Math.sin(c.angle) * speed * 3.6 * dt;
}
