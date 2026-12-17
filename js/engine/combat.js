// js/engine/combat.js
import { constrainToBowl, getBowlHalfWidthAtY, getWaterSurfaceY } from './fish_bowl.js';
export { INSTINCT_DB } from '../../card/instinct/index.js';

export const MAX_SPHISH_PER_TEAM = 3;
export const DRY_REGULATION_SEC = 15.0;
export const SUDDEN_DEATH_SEC = 10.0;

// Weapon & Shield cards intentionally disabled during animal/instinct balance phase.
// Future redesign will re-enable them as 100%-success, longer-cooldown skills.
const EQUIP_CARDS_ENABLED = false;
const PUFFER_BOUNCE_SPEED = 240;

export function isDryPhase(phase) {
  return phase === 'DRY_REGULATION' || phase === 'SUDDEN_DEATH' || phase === 'DRY_FINALE';
}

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
    type, x, y,
    life: opts.life || 0.45,
    maxLife: opts.life || 0.45,
    color: opts.color || '#38bdf8',
    radius: opts.radius || 24,
    text: opts.text || '',
    angle: opts.angle || 0
  });
}

function angleDiff(a, b) {
  return Math.atan2(Math.sin(a - b), Math.cos(a - b));
}

function ensureInstinctFields(c) {
  if (c.slitherPhase === undefined) c.slitherPhase = Math.random() * Math.PI * 2;
  if (c.chargeMeter === undefined) c.chargeMeter = 0;
  if (c.hitFlash === undefined) c.hitFlash = 0;
  if (c.cdRate === undefined) c.cdRate = 1.0;

  // Shared CC / cooldowns
  if (c.skillCd === undefined) c.skillCd = 0;
  if (c.atkCd === undefined) c.atkCd = 0;
  if (c.quillCd === undefined) c.quillCd = 0;
  if (c.puffCd === undefined) c.puffCd = 0;
  if (c.evadeCd === undefined) c.evadeCd = 0;
  if (c.backoffTimer === undefined) c.backoffTimer = 0;
  if (c.provokedTimer === undefined) c.provokedTimer = 0;
  if (c.slowTimer === undefined) c.slowTimer = 0;
  if (c.venomTimer === undefined) c.venomTimer = 0;
  if (c.venomDps === undefined) c.venomDps = 0;
  if (c.stunTimer === undefined) c.stunTimer = 0;
  if (c.pendingAttackEnd === undefined) c.pendingAttackEnd = null;

  // Mantis / Gharial atomic hold state
  if (c.grappleTargetId === undefined) c.grappleTargetId = null;
  if (c.grappleTimer === undefined) c.grappleTimer = 0;
  if (c.grappleTickTimer === undefined) c.grappleTickTimer = 0;
  if (c.grappleSummary === undefined) c.grappleSummary = null;
  if (c.grabbedById === undefined) c.grabbedById = null;

  if (c.deathRollTargetId === undefined) c.deathRollTargetId = null;
  if (c.deathRollTimer === undefined) c.deathRollTimer = 0;
  if (c.deathRollTickTimer === undefined) c.deathRollTickTimer = 0;
  if (c.deathRollSummary === undefined) c.deathRollSummary = null;

  // Deer fields
  if (c.sightEscapeCd === undefined) c.sightEscapeCd = 0;
  if (c.sightEscapeTimer === undefined) c.sightEscapeTimer = 0;
  if (c.sightEscapeAng === undefined) c.sightEscapeAng = c.angle || 0;
  if (c.deerHitWindowTimer === undefined) c.deerHitWindowTimer = 0;
  if (c.deerHitOriginX === undefined) c.deerHitOriginX = c.x;
  if (c.deerHitOriginY === undefined) c.deerHitOriginY = c.y;
  if (c.deerChargeTimer === undefined) c.deerChargeTimer = 0;
  if (c.deerChargeAng === undefined) c.deerChargeAng = c.angle || 0;
  if (c.deerChargeCd === undefined) c.deerChargeCd = 0;
  if (c.deerRetaliating === undefined) c.deerRetaliating = false;
  if (c.deerRetaliateTargetId === undefined) c.deerRetaliateTargetId = null;
  if (c.deerChargeHitCd === undefined) c.deerChargeHitCd = 0;

  // Hedgehog patrol fields
  if (c.patrolCd === undefined) c.patrolCd = 0;
  if (c.patrolState === undefined) c.patrolState = 'idle'; // 'idle' | 'forward' | 'backward' | 'chase' | 'retreat'
  if (c.patrolTimer === undefined) c.patrolTimer = 0;
  if (c.patrolDir === undefined) c.patrolDir = c.angle || 0;
  if (c.patrolTargetId === undefined) c.patrolTargetId = null;

  // Pufferfish ricochet fields
  if (c.pufferBouncing === undefined) c.pufferBouncing = false;
  if (c.pufferBouncesLeft === undefined) c.pufferBouncesLeft = 0;
  if (c.pufferWallCd === undefined) c.pufferWallCd = 0;
  if (c.pufferHitMap === undefined) c.pufferHitMap = {};
  if (c.pctPoisonTimer === undefined) c.pctPoisonTimer = 0;
  if (c.pctPoisonDps === undefined) c.pctPoisonDps = 0;

  // Bee loop / retaliation / last-stand fields
  if (c.beeHomeX === undefined) c.beeHomeX = c.x;
  if (c.beeHomeY === undefined) c.beeHomeY = c.y;
  if (c.beeOrbitAng === undefined) c.beeOrbitAng = Math.random() * Math.PI * 2;
  if (c.beeState === undefined) c.beeState = 'circle'; // 'circle' | 'retaliate' | 'last_stand' | 'retreat'
  if (c.beeTargetId === undefined) c.beeTargetId = null;
  if (c.beeActionTimer === undefined) c.beeActionTimer = 0;
  if (c.beeRetaliateCd === undefined) c.beeRetaliateCd = 0;
  if (c.beeLowHpCd === undefined) c.beeLowHpCd = 0;
  if (c.beeRetreatAng === undefined) c.beeRetreatAng = c.angle || 0;
}

function isUnstoppable(c) {
  return getActiveInstinctId(c) === 'deer' && c.deerChargeTimer > 0 && c.species.hitChargeUnstoppable !== false;
}

function isNonFrontAttack(target, hitAngleFromTarget) {
  const safeHalf = target.species.frontSafeHalfAngle ?? (Math.PI / 4);
  return Math.abs(angleDiff(hitAngleFromTarget, target.angle)) > safeHalf;
}

function isInCrocVision(c, target) {
  const range = (c.species.visionRange ?? 115) + target.radius;
  if (Math.hypot(target.x - c.x, target.y - c.y) > range) return false;
  const angTo = Math.atan2(target.y - c.y, target.x - c.x);
  const fwdHalf = c.species.visionForwardHalfAngle ?? 0.55;
  const upHalf = c.species.visionUpwardHalfAngle ?? 0.65;
  const inForward = Math.abs(angleDiff(angTo, c.angle)) <= fwdHalf;
  const inUpward = Math.abs(angleDiff(angTo, -Math.PI / 2)) <= upHalf;
  return inForward || inUpward;
}

function isInBeeVision(bee, target) {
  const facingDir = Math.cos(bee.angle) >= 0 ? 1 : -1;
  const dx = target.x - bee.x;
  if (dx * facingDir < -target.radius * 0.5) return false;
  const halfH = (bee.species.visionHalfHeight ?? 28) + target.radius;
  return Math.abs(target.y - bee.y) <= halfH;
}

function findFirstEnemyInBeeVision(state, bee) {
  let best = null;
  let bestDist = Infinity;
  for (const o of state.creatures) {
    if (o.id === bee.id || o.team === bee.team || o.hp <= 0) continue;
    if (!isInBeeVision(bee, o)) continue;
    const d = Math.hypot(o.x - bee.x, o.y - bee.y);
    if (d < bestDist) { bestDist = d; best = o; }
  }
  return best;
}

function releaseHoldBy(state, addLog, holder, opts = {}) {
  const { applyMantisCd = false, emitAttackEnd = false, interrupted = false } = opts;

  if (holder.grappleTargetId) {
    const victim = state.creatures.find(o => o.id === holder.grappleTargetId);
    const summary = holder.grappleSummary;
    if (victim && victim.grabbedById === holder.id) victim.grabbedById = null;
    holder.grappleTargetId = null;
    holder.grappleTimer = 0;
    holder.grappleSummary = null;
    if (applyMantisCd) holder.skillCd = holder.species.skillCd ?? 12.0;
    if (emitAttackEnd && victim && victim.hp > 0 && summary) {
      summary.interrupted = interrupted;
      endAttack(state, addLog, holder, victim, summary);
    }
  }

  if (holder.deathRollTargetId) {
    const victim = state.creatures.find(o => o.id === holder.deathRollTargetId);
    const summary = holder.deathRollSummary;
    if (victim && victim.grabbedById === holder.id) victim.grabbedById = null;
    holder.deathRollTargetId = null;
    holder.deathRollTimer = 0;
    holder.deathRollSummary = null;
    if (emitAttackEnd && victim && victim.hp > 0 && summary) {
      summary.interrupted = interrupted;
      endAttack(state, addLog, holder, victim, summary);
    }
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
    holder.grappleSummary = null;
    holder.skillCd = holder.species.skillCd ?? 12.0;
  }
  if (holder.deathRollTargetId === victim.id) {
    holder.deathRollTargetId = null;
    holder.deathRollTimer = 0;
    holder.deathRollSummary = null;
  }
}

// ============================================================================
// ATOMIC ATTACK LIFECYCLE: startAttack -> applyDamageTick -> endAttack
// ============================================================================

export function startAttack(state, attacker, target, opts = {}) {
  if (!target || target.hp <= 0) return { ok: false, negated: false };
  ensureInstinctFields(target);
  if (attacker) ensureInstinctFields(attacker);

  const targetInstinct = getActiveInstinctId(target);

  // Mouse-Deer 10% chance to evade any form of attack
  if (!opts.unavoidable && targetInstinct === 'deer' && target.species.evadeChance > 0) {
    const active = target.species.evadeScope !== 'charging_only' || target.deerChargeTimer > 0;
    if (active && Math.random() < target.species.evadeChance) {
      spawnEffect(state, 'text', target.x, target.y - target.radius - 10, { text: '💨 EVADE!', color: '#0284c7', life: 0.65 });
      return { ok: false, negated: true };
    }
  }

  const originX = attacker ? attacker.x : (opts.originX ?? target.x);
  const originY = attacker ? attacker.y : (opts.originY ?? target.y);

  return {
    ok: true,
    negated: false,
    summary: {
      totalDmg: 0,
      isProjectile: !!opts.isProjectile,
      originX,
      originY,
      hitAngleFromTarget: Math.atan2(originY - target.y, originX - target.x),
      fromDeerCharge: !!opts.fromDeerCharge,
      interrupted: false
    }
  };
}

export function applyDamageTick(state, addLog, attacker, target, opts = {}) {
  if (!target || target.hp <= 0) return 0;
  ensureInstinctFields(target);
  if (attacker) ensureInstinctFields(attacker);

  // Desert Hedgehog poison immunity (blocks both Pufferfish % poison & Snake venom)
  if (opts.isPoison && target.species.poisonImmune) {
    if (!opts.silentImmune) {
      spawnEffect(state, 'text', target.x, target.y - target.radius - 10, { text: '🛡️ IMMUNE', color: '#0284c7', life: 0.65 });
    }
    return 0;
  }

  const targetInstinct = getActiveInstinctId(target);
  const attackerInstinct = attacker ? getActiveInstinctId(attacker) : null;

  let dmg = opts.dmg ?? 0;

  // Shark Blood Frenzy bonus damage (direct attacks only)
  if (!opts.isDoT && attacker && attackerInstinct === 'shark' && attacker.frenzyActive) {
    dmg *= 1 + (attacker.species.frenzyBonus || 0.25);
  }

  // Passive Damage Reduction (skipped for DoT or true-damage skills like Bee Last-Stand)
  if (!opts.bypassDr && !opts.isDoT) {
    let dr = target.species.dr ?? (targetInstinct === 'crocodile' ? 0.10 : 0);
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
    target.hitFlash = 0.16;
    target.stealthed = false;
    target.idleTime = 0;
    spawnEffect(state, 'text', target.x + (Math.random() - 0.5) * 14, target.y - target.radius - 4, {
      text: `-${Math.round(applied)}`,
      color: opts.textColor || '#e11d48',
      life: 0.65
    });
  }

  // Vulture Bee lifesteal: recovers exact HP dealt on each direct attack
  if (!opts.isDoT && !opts.noLifesteal && attacker && attacker.hp > 0 && attacker.species.lifestealPct > 0 && applied > 0) {
    const heal = Math.round(applied * attacker.species.lifestealPct);
    const before = attacker.hp;
    attacker.hp = Math.min(attacker.maxHp, attacker.hp + heal);
    const gained = Math.round(attacker.hp - before);
    if (gained > 0) {
      spawnEffect(state, 'text', attacker.x, attacker.y - attacker.radius - 12, { text: `+${gained} 💚`, color: '#16a34a', life: 0.65 });
    }
  }

  // Knockback (blocked if target is unstoppable charging Deer)
  if (!opts.isDoT && attacker && opts.kb && !isUnstoppable(target)) {
    const ang = Math.atan2(target.y - attacker.y, target.x - attacker.x);
    const kbMult = target.species.kbMult || 1.0;
    target.vx += Math.cos(ang) * opts.kb * kbMult;
    target.vy += Math.sin(ang) * opts.kb * kbMult;
  }

  // Snake Venomous Coil on direct hit
  if (!opts.isDoT && attacker && attackerInstinct === 'snake') {
    if (!target.species.poisonImmune) {
      const vDur = attacker.species.venomDur || 3.5;
      const vDps = attacker.species.venomDps || 9;
      target.venomTimer = Math.max(target.venomTimer, vDur);
      target.venomDps = Math.max(target.venomDps || 0, vDps);
      spawnEffect(state, 'text', target.x, target.y - target.radius - 16, { text: '☠️ VENOM', color: '#16a34a', life: 0.7 });
    } else {
      spawnEffect(state, 'text', target.x, target.y - target.radius - 16, { text: '🛡️ IMMUNE', color: '#0284c7', life: 0.7 });
    }
    const sDur = attacker.species.constrict ? 2.5 : 1.5;
    target.slowTimer = Math.max(target.slowTimer, sDur);
    attacker.backoffTimer = 0.75;
  }

  if (target.hp <= 0) {
    target.hp = 0;
    handleKO(state, addLog, target, attacker);
  }
  return applied;
}

export function endAttack(state, addLog, attacker, target, summary) {
  if (!target || target.hp <= 0 || !summary || summary.totalDmg <= 0) return;
  if (target.grabbedById) return; // Safety guard: never fire reactive defense while pinned

  ensureInstinctFields(target);
  const targetInstinct = getActiveInstinctId(target);

  // 1. DEER: Post-Hit Charge / Moose 50% Retaliate Charge
  if (targetInstinct === 'deer' && !summary.fromDeerCharge) {
    if (target.species.hitChargeMode === 'retaliate_nearest') {
      const chance = target.species.retaliateChargeChance ?? 0.50;
      const cd = target.species.hitChargeCd ?? 0;
      if (target.deerChargeTimer <= 0 && target.deerChargeCd <= 0 && Math.random() < chance) {
        const nearFoe = findNearestEnemy(state, target, target.species.visionRange ?? 135, false);
        if (nearFoe) {
          target.deerRetaliating = true;
          target.deerRetaliateTargetId = nearFoe.id;
          target.deerChargeTimer = 2.5;
          target.deerChargeAng = Math.atan2(nearFoe.y - target.y, nearFoe.x - target.x);
          target.deerChargeCd = cd;
          spawnEffect(state, 'text', target.x, target.y - target.radius - 14, { text: '🫎 CHARGE!', color: '#57534e', life: 0.7 });
        }
      }
    } else {
      target.deerHitOriginX = summary.originX;
      target.deerHitOriginY = summary.originY;
      target.deerHitWindowTimer = target.species.hitChargeWindow ?? 8.0;
    }
  }

  // 2. HEDGEHOG (Melee non-front directional quills: 47 LP + pushback, 10s CD)
  if (targetInstinct === 'hedgehog' && target.species.quillTrigger !== 'proximity_non_front') {
    if (!summary.isProjectile && attacker && attacker.hp > 0 && target.quillCd <= 0) {
      if (isNonFrontAttack(target, summary.hitAngleFromTarget)) {
        triggerHedgehogQuillDef(state, addLog, target, attacker);
      }
    }
  }

  // 3. PUFFERFISH: Ricochet Toxin Bounce (3 bounces, 20s CD)
  if (targetInstinct === 'pufferfish') {
    triggerPufferBounce(state, target, attacker, summary);
  }

  // 4. BEE: Retaliation Sting (only if attacker is within Bee's horizontal vision at AttackEnd, 7s CD)
  if (targetInstinct === 'bee') {
    if (target.beeState === 'circle' && target.beeRetaliateCd <= 0 && attacker && attacker.hp > 0) {
      if (isInBeeVision(target, attacker)) {
        target.beeState = 'retaliate';
        target.beeTargetId = attacker.id;
        target.beeActionTimer = 3.5; // chase safety cap
        spawnEffect(state, 'text', target.x, target.y - target.radius - 12, { text: '🐝 RETALIATE!', color: '#d97706', life: 0.6 });
      }
    }
  }

  // 5. Existing #7–#10 reactive hooks (pending individual review)
  if (attacker && targetInstinct === 'ox') {
    target.provokedTimer = 5.0;
    target.grudgeId = attacker.id;
  }
  if (attacker && targetInstinct === 'dog' && target.species.packRole === 'agile' && target.evadeCd <= 0) {
    target.evadeCd = 4.0;
    target.grudgeId = attacker.id;
    const sideAng = target.angle + (Math.random() < 0.5 ? Math.PI / 2 : -Math.PI / 2);
    target.vx += Math.cos(sideAng) * 140;
    target.vy += Math.sin(sideAng) * 140;
    spawnEffect(state, 'text', target.x, target.y - target.radius - 14, { text: '💨 EVADE', color: '#ea580c', life: 0.65 });
  }
}

// Atomic single-hit convenience wrapper
export function resolveHit(state, addLog, attacker, target, hitInfo) {
  const start = startAttack(state, attacker, target, hitInfo);
  if (!start.ok) return { hit: false, negated: start.negated, dmg: 0 };

  let dmg = hitInfo.dmg ?? 0;
  let kbVal = hitInfo.kb ?? 45;

  // Ox Stampede Gore Impact
  if (attacker && getActiveInstinctId(attacker) === 'ox' && !hitInfo.isProjectile && attacker.chargeMeter >= 0.85) {
    dmg += attacker.species.chargeDmg || 26;
    kbVal += attacker.species.chargeKb || 140;
    attacker.chargeMeter = 0;
    attacker.provokedTimer = 0;
    spawnEffect(state, 'ring', target.x, target.y, { color: '#f59e0b', radius: target.radius + 20, life: 0.45 });
    spawnEffect(state, 'text', target.x, target.y - target.radius - 18, { text: '💥 GORE!', color: '#d97706', life: 0.8 });
    addLog(`🐂 ${attacker.species.name} landed a Stampede Gore on ${target.species.name}!`, 'text-amber-700');
  }

  const applied = applyDamageTick(state, addLog, attacker, target, {
    dmg,
    kb: kbVal,
    bypassDr: !!hitInfo.bypassDr,
    noLifesteal: !!hitInfo.noLifesteal
  });
  start.summary.totalDmg = applied;

  if (target.hp > 0 && !hitInfo.deferAttackEnd) {
    endAttack(state, addLog, attacker, target, start.summary);
  }
  return { hit: true, negated: false, dmg: applied, summary: start.summary };
}

function triggerHedgehogQuillDef(state, addLog, hedgehog, offender) {
  hedgehog.quillCd = hedgehog.species.quillCd ?? 10.0;
  const qDmg = hedgehog.species.quillDmg ?? 47;
  const qKb = hedgehog.species.quillKb ?? 115;

  applyDamageTick(state, addLog, hedgehog, offender, {
    dmg: qDmg,
    kb: qKb,
    textColor: '#57534e',
    noLifesteal: true
  });
  spawnEffect(state, 'ring', hedgehog.x, hedgehog.y, { color: '#78716c', radius: hedgehog.radius + 14, life: 0.35 });
  spawnEffect(state, 'text', offender.x, offender.y - offender.radius - 12, { text: `🦔 -${qDmg} LP!`, color: '#57534e', life: 0.75 });
  addLog(`🦔 ${hedgehog.species.name}'s quills struck ${offender.species.name} for ${qDmg} LP!`, 'text-stone-700');
}

function triggerPufferBounce(state, target, attacker, summary) {
  if (target.pufferBouncing || target.puffCd > 0) return false;
  const bounceCount = target.species.bounceCount ?? 3;
  const cd = target.species.puffCd ?? 20.0;

  let launchAng;
  if (attacker) {
    launchAng = Math.atan2(target.y - attacker.y, target.x - attacker.x);
  } else if (summary) {
    launchAng = Math.atan2(target.y - summary.originY, target.x - summary.originX);
  } else {
    launchAng = Math.random() * Math.PI * 2;
  }

  target.pufferBouncing = true;
  target.pufferBouncesLeft = bounceCount;
  target.pufferWallCd = 0.14;
  target.pufferHitMap = {};
  target.puffedTimer = 6.0;
  target.puffCd = cd;
  target.vx = Math.cos(launchAng) * PUFFER_BOUNCE_SPEED;
  target.vy = Math.sin(launchAng) * PUFFER_BOUNCE_SPEED;

  spawnEffect(state, 'ring', target.x, target.y, { color: '#eab308', radius: target.radius * 2.0, life: 0.4 });
  spawnEffect(state, 'text', target.x, target.y - target.radius - 14, { text: '🎈 BOUNCE!', color: '#ca8a04', life: 0.7 });
  return true;
}

function applyPufferBounceHit(state, addLog, puffer, other, nx, ny) {
  const now = state.elapsed;
  const lastHit = puffer.pufferHitMap[other.id] ?? -99;
  if (now - lastHit < 0.25) return;
  puffer.pufferHitMap[other.id] = now;

  puffer.vx = -nx * PUFFER_BOUNCE_SPEED;
  puffer.vy = -ny * PUFFER_BOUNCE_SPEED;
  puffer.pufferBouncesLeft -= 1;

  spawnEffect(state, 'ring', (puffer.x + other.x) * 0.5, (puffer.y + other.y) * 0.5, { color: '#facc15', radius: 18, life: 0.28 });

  if (other.team !== puffer.team && other.hp > 0) {
    if (other.species.poisonImmune) {
      spawnEffect(state, 'text', other.x, other.y - other.radius - 12, { text: '🛡️ POISON IMMUNE', color: '#0284c7', life: 0.85 });
    } else {
      const pct = puffer.species.poisonMaxHpPct ?? 0.15;
      const dur = puffer.species.poisonDur ?? 10.0;
      const dps = (other.maxHp * pct) / dur;
      other.pctPoisonTimer = dur;
      other.pctPoisonDps = Math.max(other.pctPoisonDps || 0, dps);
      other.hitFlash = 0.12;
      spawnEffect(state, 'text', other.x, other.y - other.radius - 12, {
        text: `☠️ -${Math.round(pct * 100)}%/${dur}s`,
        color: '#7e22ce',
        life: 0.9
      });
      addLog(`🐡 ${puffer.species.name} poisoned ${other.species.name} (${Math.round(pct * 100)}% max HP over ${dur}s)!`, 'text-purple-700');
    }

    if (puffer.species.bounceKnockback && !isUnstoppable(other)) {
      const kb = puffer.species.bounceKnockback;
      const kbMult = other.species.kbMult || 1.0;
      other.vx += nx * kb * kbMult;
      other.vy += ny * kb * kbMult;
    }
  }

  if (puffer.pufferBouncesLeft <= 0) {
    puffer.pufferBouncing = false;
    puffer.puffedTimer = Math.min(puffer.puffedTimer, 0.8);
  }
}

function handlePufferWallBounce(state, c) {
  if (!c.pufferBouncing) return;
  const { cx, cy, topY, bottomY } = state.bowl;
  const surfY = getWaterSurfaceY(state);
  const minY = isDryPhase(state.phase)
    ? (bottomY - c.radius * 1.4)
    : Math.max(topY + c.radius, surfY + c.radius * 0.45);
  const maxY = bottomY - c.radius;
  const halfW = Math.max(0, getBowlHalfWidthAtY(state.bowl, c.y) - c.radius - 4);

  let bounced = false;
  if (c.y >= maxY && c.vy > 0) {
    c.y = maxY; c.vy = -Math.abs(c.vy); bounced = true;
  } else if (c.y <= minY && c.vy < 0) {
    c.y = minY; c.vy = Math.abs(c.vy); bounced = true;
  } else if ((c.x <= cx - halfW && c.vx < 0) || (c.x >= cx + halfW && c.vx > 0)) {
    c.x = c.x < cx ? (cx - halfW) : (cx + halfW);
    const dx = cx - c.x, dy = cy - c.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = dx / len, ny = dy / len;
    const dot = c.vx * nx + c.vy * ny;
    if (dot < 0) { c.vx -= 2 * dot * nx; c.vy -= 2 * dot * ny; }
    else { c.vx = -c.vx; }
    bounced = true;
  }

  if (bounced) {
    const spd = Math.hypot(c.vx, c.vy) || 1;
    c.vx = (c.vx / spd) * PUFFER_BOUNCE_SPEED;
    c.vy = (c.vy / spd) * PUFFER_BOUNCE_SPEED;
    if (c.pufferWallCd <= 0) {
      c.pufferWallCd = 0.15;
      c.pufferBouncesLeft -= 1;
      spawnEffect(state, 'ring', c.x, c.y, { color: '#eab308', radius: c.radius + 8, life: 0.25 });
      if (c.pufferBouncesLeft <= 0) {
        c.pufferBouncing = false;
        c.puffedTimer = Math.min(c.puffedTimer, 0.8);
      }
    }
  }
}

export function handleKO(state, addLog, victim, killer) {
  releaseHoldBy(state, addLog, victim, { applyMantisCd: false, emitAttackEnd: false });
  releaseAnyHolderOf(state, victim);
  victim.pendingAttackEnd = null;
  spawnEffect(state, 'ring', victim.x, victim.y, { color: '#f43f5e', radius: victim.radius * 1.8, life: 0.5 });

  // No EXP, no leveling, and no +80 HP heal-on-KO
  if (killer && killer.id !== victim.id) {
    addLog(`💥 ${killer.species.name} KO'd ${victim.species.name}!`, 'text-rose-600');
  } else {
    addLog(`💥 ${victim.species.name} was KO'd!`, 'text-rose-600');
  }
}

// ============================================================================
// SIMULATION TICK (DRAINING -> 15s DRY REGULATION -> 10s SUDDEN DEATH)
// ============================================================================

export function updateSimulation(state, dt, callbacks) {
  const { addLog, finishMatch } = callbacks;
  if (state.phase === 'SETUP') {
    for (let i = state.effects.length - 1; i >= 0; i--) {
      state.effects[i].life -= dt;
      if (state.effects[i].life <= 0) state.effects.splice(i, 1);
    }
    return;
  }
  if (state.paused || state.phase === 'FINISHED') return;
  const stepDt = dt * state.speedMult;

  const totalRegDur = Math.max(10, state.drainDuration || 60);
  const dryRegDur = Math.min(DRY_REGULATION_SEC, Math.max(0, totalRegDur - 5));
  const activeDrainDur = Math.max(1, totalRegDur - dryRegDur);

  // --- Match Clock & Drain Phases ---
  if (state.phase === 'DRAINING') {
    state.elapsed += stepDt;
    state.waterLevel = Math.max(0, 1 - state.elapsed / activeDrainDur);

    if (Math.random() < 0.35 * state.speedMult && state.waterLevel > 0.05) {
      const { cx, bottomY } = state.bowl;
      state.bubbles.push({
        x: cx + (Math.random() - 0.5) * 44,
        y: bottomY - 26 - Math.random() * 40,
        r: 1.8 + Math.random() * 2.2,
        vx: 0, vy: 42 + Math.random() * 25, life: 0.7, isDrain: true
      });
    }

    if (state.elapsed >= activeDrainDur) {
      state.waterLevel = 0;
      state.phase = 'DRY_REGULATION';
      addLog(`🚨 WATER 0% — Final ${dryRegDur.toFixed(0)}s on Dry Floor!`, 'text-amber-700 font-bold');
    }
  } else if (state.phase === 'DRY_REGULATION') {
    state.waterLevel = 0;
    state.elapsed += stepDt;
    if (state.elapsed >= totalRegDur) {
      const hpA = getTeamTotalHp(state, 'A');
      const hpB = getTeamTotalHp(state, 'B');
      if (Math.abs(hpA - hpB) > 0.001) {
        finishMatch();
        return;
      }
      state.phase = 'SUDDEN_DEATH';
      state.finaleTimer = SUDDEN_DEATH_SEC;
      addLog('⚡ HP TIED AT 0s — 10s DRY FLOOR SUDDEN DEATH! First team to lose HP loses!', 'text-rose-600 font-extrabold');
    }
  } else if (state.phase === 'SUDDEN_DEATH' || state.phase === 'DRY_FINALE') {
    state.waterLevel = 0;
    state.finaleTimer = Math.max(0, state.finaleTimer - stepDt);
  }

  for (let i = state.tapSpots.length - 1; i >= 0; i--) {
    state.tapSpots[i].timer -= stepDt;
    if (state.tapSpots[i].timer <= 0) state.tapSpots.splice(i, 1);
  }

  // --- Compute Japanese Honeybee Non-Stacking Cooldown Aura (Teammates Only) ---
  for (const c of state.creatures) {
    if (c.hp <= 0) continue;
    ensureInstinctFields(c);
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

  const drainProgress = 1 - state.waterLevel;
  const { cx, bottomY } = state.bowl;
  const dryNow = isDryPhase(state.phase);

  for (const c of state.creatures) {
    if (c.hp <= 0) continue;
    const cdDt = stepDt * c.cdRate;

    // Non-CD visual & duration timers
    if (c.hitFlash > 0) c.hitFlash -= stepDt;
    if (c.swingAnim > 0) c.swingAnim -= stepDt;
    if (c.pufferWallCd > 0) c.pufferWallCd -= stepDt;
    if (c.puffedTimer > 0) c.puffedTimer -= stepDt;
    if (c.frozenTimer > 0) c.frozenTimer -= stepDt;
    if (c.scrambleTimer > 0) c.scrambleTimer -= stepDt;
    if (c.recoveryTimer > 0) c.recoveryTimer -= stepDt;
    if (c.slowTimer > 0) c.slowTimer -= stepDt;
    if (c.backoffTimer > 0) c.backoffTimer -= stepDt;
    if (c.provokedTimer > 0) c.provokedTimer -= stepDt;
    if (c.sightEscapeTimer > 0) c.sightEscapeTimer = Math.max(0, c.sightEscapeTimer - stepDt);
    if (c.deerHitWindowTimer > 0) c.deerHitWindowTimer = Math.max(0, c.deerHitWindowTimer - stepDt);
    if (c.deerChargeHitCd > 0) c.deerChargeHitCd = Math.max(0, c.deerChargeHitCd - stepDt);

    // Stun timer — flushes deferred AttackEnd (e.g. Saltwater Croc 2s snap stun) once stun expires
    if (c.stunTimer > 0) {
      c.stunTimer = Math.max(0, c.stunTimer - stepDt);
      if (c.stunTimer <= 0 && c.pendingAttackEnd) {
        const pending = c.pendingAttackEnd;
        c.pendingAttackEnd = null;
        endAttack(state, addLog, pending.attacker, c, pending.summary);
      }
    }

    // Skill Cooldowns (accelerated 20% by Japanese Honeybee aura for teammates, non-stacking)
    if (c.atkCd > 0) c.atkCd = Math.max(0, c.atkCd - cdDt);
    if (c.skillCd > 0) c.skillCd = Math.max(0, c.skillCd - cdDt);
    if (c.puffCd > 0) c.puffCd = Math.max(0, c.puffCd - cdDt);
    if (c.quillCd > 0) c.quillCd = Math.max(0, c.quillCd - cdDt);
    if (c.evadeCd > 0) c.evadeCd = Math.max(0, c.evadeCd - cdDt);
    if (c.sightEscapeCd > 0) c.sightEscapeCd = Math.max(0, c.sightEscapeCd - cdDt);
    if (c.deerChargeCd > 0) c.deerChargeCd = Math.max(0, c.deerChargeCd - cdDt);
    if (c.patrolCd > 0) c.patrolCd = Math.max(0, c.patrolCd - cdDt);
    if (c.beeRetaliateCd > 0) c.beeRetaliateCd = Math.max(0, c.beeRetaliateCd - cdDt);
    if (c.beeLowHpCd > 0) c.beeLowHpCd = Math.max(0, c.beeLowHpCd - cdDt);

    // DoT ticks (pure DamageTick — never trigger AttackEnd)
    if (c.burnTimer > 0) {
      c.burnTimer -= stepDt;
      applyDamageTick(state, addLog, null, c, { dmg: 12 * stepDt, isDoT: true });
      if (c.hp <= 0) continue;
    }
    if (c.venomTimer > 0) {
      c.venomTimer -= stepDt;
      applyDamageTick(state, addLog, null, c, { dmg: (c.venomDps || 9) * stepDt, isDoT: true, isPoison: true, silentImmune: true });
      if (c.hp <= 0) continue;
    }
    if (c.pctPoisonTimer > 0) {
      c.pctPoisonTimer -= stepDt;
      applyDamageTick(state, addLog, null, c, { dmg: (c.pctPoisonDps || 0) * stepDt, isDoT: true, isPoison: true, silentImmune: true });
      if (c.hp <= 0) continue;
    }

    c.radius = (c.puffedTimer > 0 || c.pufferBouncing) ? c.baseRadius * 1.48 : c.baseRadius;

    // Pinned by Mantis hold or Gharial death roll
    if (c.grabbedById) {
      const holder = state.creatures.find(o => o.id === c.grabbedById && o.hp > 0);
      if (!holder) {
        c.grabbedById = null;
      } else {
        c.vx = 0;
        c.vy = 0;
        c.statusTag = '😣 Held';
        continue;
      }
    }

    // Drain current / Dry floor gravity (skipped while Pufferfish is ricocheting)
    if (!c.pufferBouncing) {
      if (!dryNow) {
        const dxD = cx - c.x, dyD = (bottomY - c.radius) - c.y;
        const distD = Math.hypot(dxD, dyD) || 1;
        const pull = 8 + drainProgress * 32;
        c.vx += (dxD / distD) * pull * stepDt;
        c.vy += (dyD / distD) * pull * stepDt;
      } else {
        c.vy += 220 * stepDt;
        c.vx += (cx - c.x) * 0.45 * stepDt;
      }
    }

    // Brandt's Hedgehog proximity non-front defense (when not pinned/stunned/frozen)
    if (getActiveInstinctId(c) === 'hedgehog' && c.species.quillTrigger === 'proximity_non_front') {
      if (c.quillCd <= 0 && c.stunTimer <= 0 && c.frozenTimer <= 0) {
        const proxExtra = c.species.proxDefRange ?? 32;
        for (const foe of state.creatures) {
          if (foe.team === c.team || foe.hp <= 0) continue;
          const dist = Math.hypot(foe.x - c.x, foe.y - c.y);
          if (dist <= c.radius + foe.radius + proxExtra) {
            const angFromHedgehog = Math.atan2(foe.y - c.y, foe.x - c.x);
            if (isNonFrontAttack(c, angFromHedgehog)) {
              triggerHedgehogQuillDef(state, addLog, c, foe);
              break;
            }
          }
        }
      }
    }

    if (c.pufferBouncing) {
      c.statusTag = `🎈 Bounce (${c.pufferBouncesLeft})`;
    } else if (c.frozenTimer > 0) {
      releaseHoldBy(state, addLog, c, { applyMantisCd: true, emitAttackEnd: true, interrupted: true });
      c.statusTag = '🧊 Frozen';
      c.vx *= 0.85; c.vy *= 0.85;
    } else if (c.stunTimer > 0) {
      releaseHoldBy(state, addLog, c, { applyMantisCd: true, emitAttackEnd: true, interrupted: true });
      c.statusTag = '💫 Stunned';
      c.vx *= 0.85; c.vy *= 0.85;
    } else if (c.recoveryTimer > 0) {
      c.statusTag = '😮‍💨 Pause';
      c.vx *= 0.90; c.vy *= 0.90;
    } else {
      runCreatureAI(state, addLog, c, stepDt);
    }

    c.x += c.vx * stepDt;
    c.y += c.vy * stepDt;

    if (c.pufferBouncing) {
      handlePufferWallBounce(state, c);
    } else {
      const drag = dryNow ? 0.82 : 0.93;
      c.vx *= Math.pow(drag, stepDt * 60);
      c.vy *= Math.pow(drag, stepDt * 60);
    }

    constrainToBowl(state, c);
  }

  // Soft circle separation + physical bump triggers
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

        // Pufferfish active ricochet counts walls or ANY Sphish (ally or opponent)
        if (a.pufferBouncing && b.hp > 0) applyPufferBounceHit(state, addLog, a, b, nx, ny);
        if (b.pufferBouncing && a.hp > 0) applyPufferBounceHit(state, addLog, b, a, -nx, -ny);

        if (a.team !== b.team) {
          // Deer charging contact (antler dmg or Moose shove)
          if (a.hp > 0 && b.hp > 0 && instA === 'deer' && a.deerChargeTimer > 0 && a.deerChargeHitCd <= 0) {
            handleDeerChargeContact(state, addLog, a, b, nx, ny);
          }
          if (a.hp > 0 && b.hp > 0 && instB === 'deer' && b.deerChargeTimer > 0 && b.deerChargeHitCd <= 0) {
            handleDeerChargeContact(state, addLog, b, a, -nx, -ny);
          }

          // Ox Stampede collision Gore
          if (a.hp > 0 && b.hp > 0 && instA === 'ox' && a.chargeMeter >= 0.85) {
            resolveHit(state, addLog, a, b, { dmg: a.species.biteDmg || 38, isProjectile: false, kb: 45 });
          }
          if (a.hp > 0 && b.hp > 0 && instB === 'ox' && b.chargeMeter >= 0.85) {
            resolveHit(state, addLog, b, a, { dmg: b.species.biteDmg || 38, isProjectile: false, kb: 45 });
          }
        }
      }
    }
  }

  state.creatures = state.creatures.filter(c => c.hp > 0);

  // Bubbles & Visual Effects
  for (let i = state.bubbles.length - 1; i >= 0; i--) {
    const b = state.bubbles[i];
    b.x += b.vx * stepDt; b.y += b.vy * stepDt; b.life -= stepDt;
    if (b.life <= 0 || (!b.isDrain && b.y < getWaterSurfaceY(state))) state.bubbles.splice(i, 1);
  }
  for (let i = state.effects.length - 1; i >= 0; i--) {
    state.effects[i].life -= stepDt;
    if (state.effects[i].life <= 0) state.effects.splice(i, 1);
  }

  // --- Sudden Death End-of-Tick Check (First team to lose HP loses) ---
  if (state.phase === 'SUDDEN_DEATH' || state.phase === 'DRY_FINALE') {
    const hpA = getTeamTotalHp(state, 'A');
    const hpB = getTeamTotalHp(state, 'B');
    if (Math.abs(hpA - hpB) > 0.001 || state.finaleTimer <= 0) {
      finishMatch();
    }
  }
}

function handleDeerChargeContact(state, addLog, deer, foe, nx, ny) {
  deer.deerChargeHitCd = 0.75;
  if (deer.deerRetaliating) {
    const push = deer.species.retaliatePushForce ?? 110;
    if (!isUnstoppable(foe)) {
      foe.vx += nx * push * (foe.species.kbMult || 1.0);
      foe.vy += ny * push * (foe.species.kbMult || 1.0);
    }
    deer.deerChargeTimer = 0;
    deer.deerRetaliating = false;
    spawnEffect(state, 'text', foe.x, foe.y - foe.radius - 10, { text: '🫎 SHOVE!', color: '#57534e', life: 0.6 });
  } else if ((deer.species.hitChargeDmg ?? 16) > 0) {
    resolveHit(state, addLog, deer, foe, {
      dmg: deer.species.hitChargeDmg ?? 16,
      isProjectile: false,
      kb: 40,
      fromDeerCharge: true
    });
  }
}

// ============================================================================
// ANIMAL INSTINCT AI
// ============================================================================

function runCreatureAI(state, addLog, c, dt) {
  const instinct = getActiveInstinctId(c);
  const dryNow = isDryPhase(state.phase);
  let speed = c.species.speed;
  let turnMult = 1.0;

  if (c.puffedTimer > 0 && !c.pufferBouncing) speed *= 0.40;
  if (c.slowTimer > 0) speed *= 0.60;
  else if (c.venomTimer > 0) speed *= 0.75;
  if (dryNow) speed *= 0.25;

  // Dog Pack Instinct
  c.packBoost = false;
  let nearbyAllies = [];
  if (instinct === 'dog') {
    nearbyAllies = state.creatures.filter(o => o.id !== c.id && o.team === c.team && o.hp > 0 && Math.hypot(o.x - c.x, o.y - c.y) < 175);
    if (nearbyAllies.length >= 1) {
      speed *= 1.18;
      c.packBoost = true;
    }
  }

  const tap = state.tapSpots[state.tapSpots.length - 1];
  const grudgeTarget = c.grudgeId ? (state.creatures.find(o => o.id === c.grudgeId && o.hp > 0) || null) : null;
  if (!grudgeTarget) c.grudgeId = null;

  // --- 1. MANTIS: Raptorial Ambush Hold (strict forward strike cone; 8s/10.4s hold; 12s CD) ---
  if (instinct === 'mantis') {
    if (c.grappleTargetId) {
      const victim = state.creatures.find(o => o.id === c.grappleTargetId && o.hp > 0);
      if (!victim) {
        releaseHoldBy(state, addLog, c, { applyMantisCd: true, emitAttackEnd: false });
        return;
      }
      c.statusTag = `🌿 Bite (${c.grappleTimer.toFixed(1)}s)`;
      c.vx *= 0.72; c.vy *= 0.72;

      const holdDist = c.radius + victim.radius + 2;
      victim.x = c.x + Math.cos(c.angle) * holdDist;
      victim.y = c.y + Math.sin(c.angle) * holdDist;
      victim.vx = 0; victim.vy = 0;
      victim.grabbedById = c.id;

      c.grappleTickTimer -= dt;
      if (c.grappleTickTimer <= 0) {
        c.grappleTickTimer = c.species.holdTickInterval ?? 1.0;
        c.swingAnim = 0.2;
        const dmgDone = applyDamageTick(state, addLog, c, victim, {
          dmg: c.species.holdTickDmg ?? 22,
          kb: 0
        });
        if (c.grappleSummary) c.grappleSummary.totalDmg += dmgDone;
      }

      c.grappleTimer -= dt;
      if (victim.hp <= 0) {
        releaseHoldBy(state, addLog, c, { applyMantisCd: true, emitAttackEnd: false });
      } else if (c.grappleTimer <= 0) {
        // Atomic AttackEnd fires right upon release
        releaseHoldBy(state, addLog, c, { applyMantisCd: true, emitAttackEnd: true, interrupted: false });
        c.statusTag = '⏳ CD';
      }
      return;
    }

    const strikeRange = c.species.strikeRange ?? 45;
    const halfCone = c.species.visionHalfAngle ?? 0.62;
    let inCone = null;
    let bestDist = Infinity;
    for (const o of state.creatures) {
      if (o.id === c.id || o.team === c.team || o.hp <= 0 || o.grabbedById) continue;
      const d = Math.hypot(o.x - c.x, o.y - c.y);
      if (d > strikeRange + o.radius) continue;
      const angTo = Math.atan2(o.y - c.y, o.x - c.x);
      if (Math.abs(angleDiff(angTo, c.angle)) <= halfCone && d < bestDist) {
        bestDist = d; inCone = o;
      }
    }

    if (inCone && c.skillCd <= 0) {
      c.angle = Math.atan2(inCone.y - c.y, inCone.x - c.x);
      const start = startAttack(state, c, inCone, { isProjectile: false });
      if (!start.ok) {
        c.skillCd = c.species.skillCd ?? 12.0; // Committed attempt evaded -> burn CD
        return;
      }
      if (isUnstoppable(inCone)) {
        // Cannot pin unstoppable charging Deer; land one bite and emit AttackEnd
        const dmgDone = applyDamageTick(state, addLog, c, inCone, { dmg: c.species.holdTickDmg ?? 22, kb: 0 });
        start.summary.totalDmg = dmgDone;
        c.skillCd = c.species.skillCd ?? 12.0;
        if (inCone.hp > 0) endAttack(state, addLog, c, inCone, start.summary);
        return;
      }
      c.grappleTargetId = inCone.id;
      c.grappleTimer = c.species.holdDuration ?? 8.0;
      c.grappleTickTimer = 0.5; // Yields exact 8 ticks in 8.0s / 10 ticks in 10.4s
      c.grappleSummary = start.summary;
      inCone.grabbedById = c.id;
      c.statusTag = '🌿 GRAB!';
      return;
    }

    c.statusTag = c.skillCd > 0 ? `⏳ ${c.skillCd.toFixed(0)}s` : '👀 Watching';
    driftPeacefully(c, speed * 0.45, dt, turnMult);
    return;
  }

  // --- 2. CROCODILE: Short-Range Ambush (10% DR; forward+upward vision; heavy snap; 25s CD) ---
  if (instinct === 'crocodile') {
    if (c.deathRollTargetId) {
      const victim = state.creatures.find(o => o.id === c.deathRollTargetId && o.hp > 0);
      if (!victim) {
        releaseHoldBy(state, addLog, c, { emitAttackEnd: false });
        return;
      }
      const drSpec = c.species.deathRoll || { duration: 1.5, ticks: 3, tickDmg: 15, spinRate: 10.0 };
      c.statusTag = '🐊 ROLL!';
      c.vx *= 0.7; c.vy *= 0.7;
      c.angle += (drSpec.spinRate ?? 10.0) * dt;
      const holdDist = c.radius + victim.radius + 1;
      victim.x = c.x + Math.cos(c.angle) * holdDist;
      victim.y = c.y + Math.sin(c.angle) * holdDist;
      victim.vx = 0; victim.vy = 0;
      victim.grabbedById = c.id;

      c.deathRollTickTimer -= dt;
      if (c.deathRollTickTimer <= 0) {
        c.deathRollTickTimer = (drSpec.duration ?? 1.5) / (drSpec.ticks ?? 3);
        const dmgDone = applyDamageTick(state, addLog, c, victim, { dmg: drSpec.tickDmg ?? 15, kb: 0 });
        if (c.deathRollSummary) c.deathRollSummary.totalDmg += dmgDone;
      }

      c.deathRollTimer -= dt;
      if (victim.hp <= 0) {
        releaseHoldBy(state, addLog, c, { emitAttackEnd: false });
      } else if (c.deathRollTimer <= 0) {
        releaseHoldBy(state, addLog, c, { emitAttackEnd: true, interrupted: false });
      }
      return;
    }

    let target = null;
    let bestDist = Infinity;
    for (const o of state.creatures) {
      if (o.id === c.id || o.team === c.team || o.hp <= 0) continue;
      if (isInCrocVision(c, o)) {
        const d = Math.hypot(o.x - c.x, o.y - c.y);
        if (d < bestDist) { bestDist = d; target = o; }
      }
    }

    if (target && c.skillCd <= 0) {
      const angTo = Math.atan2(target.y - c.y, target.x - c.x);
      const snapRange = (c.species.snapRange ?? 38) + target.radius;
      c.statusTag = '🐊 Stalking';
      steerTowardAngle(c, angTo, speed, dt, turnMult);

      if (bestDist <= snapRange) {
        c.statusTag = '🐊 SNAP!';
        c.skillCd = c.species.skillCd ?? 25.0;
        const lungeForce = c.species.lunge ?? 110;
        c.vx += Math.cos(c.angle) * lungeForce;
        c.vy += Math.sin(c.angle) * lungeForce;
        c.swingAnim = 0.3;

        const hasFollowup = !!(c.species.deathRoll || c.species.snapStunDur);
        const res = resolveHit(state, addLog, c, target, {
          dmg: c.species.snapDmg ?? c.species.biteDmg ?? 90,
          isProjectile: false,
          kb: hasFollowup ? 0 : 65,
          deferAttackEnd: hasFollowup
        });

        if (res.hit && target.hp > 0) {
          if (c.species.snapStunDur && !isUnstoppable(target)) {
            target.stunTimer = Math.max(target.stunTimer, c.species.snapStunDur);
            target.pendingAttackEnd = { attacker: c, summary: res.summary };
            spawnEffect(state, 'text', target.x, target.y - target.radius - 14, {
              text: `💫 STUN ${c.species.snapStunDur}s`,
              color: '#d97706',
              life: 0.9
            });
          } else if (c.species.deathRoll && !target.grabbedById && !isUnstoppable(target)) {
            const drSpec = c.species.deathRoll;
            c.deathRollTargetId = target.id;
            c.deathRollTimer = drSpec.duration ?? 1.5;
            c.deathRollTickTimer = (drSpec.duration ?? 1.5) / (drSpec.ticks ?? 3);
            c.deathRollSummary = res.summary;
            target.grabbedById = c.id;
          } else if (hasFollowup) {
            endAttack(state, addLog, c, target, res.summary);
          }
        }
      }
      return;
    }

    c.statusTag = c.skillCd > 0 ? `🐊 CD (${c.skillCd.toFixed(0)}s)` : '💤 Ambush';
    return;
  }

  // --- 3. DEER: Alert Sprinter & Charge (360° vision; 17s flee; post-hit charge) ---
  if (instinct === 'deer') {
    const visionRange = c.species.visionRange ?? 135;

    if (c.deerChargeTimer > 0) {
      c.deerChargeTimer = Math.max(0, c.deerChargeTimer - dt);
      if (c.deerRetaliating) {
        const foe = state.creatures.find(o => o.id === c.deerRetaliateTargetId && o.hp > 0);
        if (foe) {
          c.deerChargeAng = Math.atan2(foe.y - c.y, foe.x - c.x);
          c.statusTag = '🫎 Retaliate!';
          steerTowardAngle(c, c.deerChargeAng, speed * 1.55, dt, 1.4);
        } else {
          c.deerChargeTimer = 0;
          c.deerRetaliating = false;
        }
      } else {
        c.statusTag = `💨 Charge (${c.deerChargeTimer.toFixed(1)}s)`;
        steerTowardAngle(c, c.deerChargeAng, speed * (c.species.hitChargeSpeedMult ?? 1.55), dt, 1.8);
      }
      if (c.deerChargeTimer <= 0) {
        c.deerRetaliating = false;
        c.deerChargeCd = c.species.hitChargeCd ?? 8.0;
        c.vx *= 0.35; c.vy *= 0.35;
      }
      return;
    }

    if (c.deerHitWindowTimer > 0 && c.deerChargeCd <= 0 && c.species.hitChargeMode !== 'retaliate_nearest') {
      c.deerChargeAng = Math.atan2(c.y - c.deerHitOriginY, c.x - c.deerHitOriginX);
      c.deerChargeTimer = c.species.hitChargeDuration ?? 5.0;
      c.deerHitWindowTimer = 0;
      c.deerRetaliating = false;
      c.angle = c.deerChargeAng;
      spawnEffect(state, 'text', c.x, c.y - c.radius - 14, { text: '🦌 CHARGE!', color: '#b45309', life: 0.7 });
      return;
    }

    if (c.sightEscapeTimer > 0) {
      c.statusTag = '💨 Flee';
      steerTowardAngle(c, c.sightEscapeAng, speed * (c.species.sightEscapeSpeedMult ?? 1.45), dt, turnMult);
      return;
    }

    if (c.sightEscapeCd <= 0) {
      const danger = findNearestEnemy(state, c, visionRange, false);
      if (danger) {
        c.sightEscapeAng = Math.atan2(c.y - danger.y, c.x - danger.x);
        c.sightEscapeTimer = 1.2;
        c.sightEscapeCd = c.species.sightEscapeCd ?? 17.0;
        c.statusTag = '💨 Startled!';
        steerTowardAngle(c, c.sightEscapeAng, speed * (c.species.sightEscapeSpeedMult ?? 1.45), dt, turnMult);
        return;
      }
    }

    if (tap) {
      c.statusTag = '🫧 Curious';
      steerTowardAngle(c, Math.atan2(tap.y - c.y, tap.x - c.x), speed * 0.6, dt, turnMult);
    } else {
      c.statusTag = c.sightEscapeCd > 0 ? '🦌 Calm' : '🦌 Alert';
      driftPeacefully(c, speed * 0.5, dt, turnMult);
    }
    return;
  }

  // --- 4. HEDGEHOG: Omnivore Patrol (every 22s/18s: 3s fwd -> 3s back; poke spotted foe & retreat) ---
  if (instinct === 'hedgehog') {
    const legDur = c.species.patrolLegDur ?? 3.0;
    const pCd = c.species.patrolCd ?? 22.0;
    const visionR = c.species.visionRange ?? 120;

    if (c.patrolState === 'idle') {
      if (c.patrolCd <= 0) {
        c.patrolState = 'forward';
        c.patrolTimer = legDur;
        c.patrolDir = c.angle;
        c.patrolTargetId = null;
      } else {
        c.statusTag = `🦔 CD (${c.patrolCd.toFixed(0)}s)`;
        c.vx *= 0.85; c.vy *= 0.85;
        return;
      }
    }

    if (c.patrolState === 'forward' || c.patrolState === 'backward') {
      const spotted = findNearestEnemy(state, c, visionR, false);
      if (spotted) {
        c.patrolState = 'chase';
        c.patrolTargetId = spotted.id;
        c.patrolTimer = 4.0; // chase timeout safety
      } else {
        const moveAng = c.patrolState === 'forward' ? c.patrolDir : (c.patrolDir + Math.PI);
        c.statusTag = c.patrolState === 'forward' ? '🦔 Patrol →' : '🦔 Patrol ←';
        steerTowardAngle(c, moveAng, speed, dt, 1.4);
        c.patrolTimer -= dt;
        if (c.patrolTimer <= 0) {
          if (c.patrolState === 'forward') {
            c.patrolState = 'backward';
            c.patrolTimer = legDur;
          } else {
            c.patrolState = 'idle';
            c.patrolCd = pCd;
          }
        }
        return;
      }
    }

    if (c.patrolState === 'chase') {
      const foe = state.creatures.find(o => o.id === c.patrolTargetId && o.hp > 0);
      c.patrolTimer -= dt;
      if (!foe || c.patrolTimer <= 0) {
        c.patrolState = 'idle';
        c.patrolCd = pCd;
        return;
      }
      c.statusTag = '🦔 Poke!';
      const dist = Math.hypot(foe.x - c.x, foe.y - c.y);
      const angTo = Math.atan2(foe.y - c.y, foe.x - c.x);
      steerTowardAngle(c, angTo, speed * 1.15, dt, 1.5);
      const reach = (c.species.biteRange ?? 30) + foe.radius;
      if (dist <= reach) {
        c.swingAnim = 0.22;
        spawnEffect(state, 'slash', c.x, c.y, { color: c.color, radius: reach * 0.65, angle: c.angle, life: 0.22 });
        resolveHit(state, addLog, c, foe, {
          dmg: c.species.patrolAttackDmg ?? 24,
          isProjectile: false,
          kb: 35
        });
        c.patrolState = 'retreat';
        c.patrolDir = Math.atan2(c.y - foe.y, c.x - foe.x);
        c.patrolTimer = c.species.patrolRetreatDur ?? 0.9;
      }
      return;
    }

    if (c.patrolState === 'retreat') {
      c.statusTag = '🦔 Backing Off';
      steerTowardAngle(c, c.patrolDir, speed * 1.05, dt, 1.4);
      c.patrolTimer -= dt;
      if (c.patrolTimer <= 0) {
        c.patrolState = 'idle';
        c.patrolCd = pCd;
        c.vx *= 0.3; c.vy *= 0.3;
      }
      return;
    }
    return;
  }

  // --- 5. PUFFERFISH: Ricochet Toxin Bounce (360° vision; drifts until hit) ---
  if (instinct === 'pufferfish') {
    c.statusTag = c.puffCd > 0 ? `🐡 CD (${c.puffCd.toFixed(0)}s)` : '🐡 Calm';
    if (tap) steerTowardAngle(c, Math.atan2(tap.y - c.y, tap.x - c.x), speed * 0.55, dt, turnMult);
    else driftPeacefully(c, speed * 0.5, dt, turnMult);
    return;
  }

  // --- 6. BEE: Infinite Small-Circle Loop, Vision-Checked Retaliation & ≤15% HP Last-Stand ---
  if (instinct === 'bee') {
    // Check ≤15% HP Last-Stand Sting while idle
    if (
      c.beeState === 'circle' &&
      !c.species.noLowHpSting &&
      c.beeLowHpCd <= 0 &&
      c.hp <= c.maxHp * (c.species.lowHpThreshold ?? 0.15)
    ) {
      const target = findFirstEnemyInBeeVision(state, c);
      if (target) {
        c.beeState = 'last_stand';
        c.beeTargetId = target.id;
        c.beeActionTimer = 5.0;
        spawnEffect(state, 'text', c.x, c.y - c.radius - 14, { text: '🐝 FINAL STING!', color: '#ea580c', life: 0.75 });
      }
    }

    // Active Retaliation or Last-Stand Sting flight
    if (c.beeState === 'retaliate' || c.beeState === 'last_stand') {
      const foe = state.creatures.find(o => o.id === c.beeTargetId && o.hp > 0);
      c.beeActionTimer -= dt;
      if (!foe || c.beeActionTimer <= 0) {
        c.beeState = 'circle';
        c.beeHomeX = c.x; c.beeHomeY = c.y;
        return;
      }
      const isLastStand = c.beeState === 'last_stand';
      c.statusTag = isLastStand ? '🐝 Last Sting!' : '🐝 Sting!';
      const angTo = Math.atan2(foe.y - c.y, foe.x - c.x);
      steerTowardAngle(c, angTo, speed * (isLastStand ? 1.45 : 1.3), dt, 1.6);

      const dist = Math.hypot(foe.x - c.x, foe.y - c.y);
      if (dist <= c.radius + foe.radius + 12) {
        c.swingAnim = 0.25;
        if (isLastStand) {
          const exactDmg = Math.max(1, Math.round(c.hp));
          resolveHit(state, addLog, c, foe, {
            dmg: exactDmg,
            isProjectile: false,
            kb: 55,
            bypassDr: true
          });
          addLog(`🐝 ${c.species.name} stung ${foe.species.name} for ${exactDmg} HP!`, 'text-orange-600');
          if (c.species.survivesLowHpSting) {
            c.beeState = 'retreat';
            c.beeRetreatAng = Math.atan2(c.y - foe.y, c.x - foe.x);
            c.beeActionTimer = c.species.lowHpRetreatDur ?? 0.85;
            c.beeLowHpCd = c.species.lowHpStingCd ?? 5.0;
          } else {
            c.hp = 0;
            handleKO(state, addLog, c, null);
          }
        } else {
          resolveHit(state, addLog, c, foe, {
            dmg: c.species.retaliateDmg ?? 24,
            isProjectile: false,
            kb: 35
          });
          c.beeState = 'retreat';
          c.beeRetreatAng = Math.atan2(c.y - foe.y, c.x - foe.x);
          c.beeActionTimer = c.species.retaliateRetreatDur ?? 0.75;
          c.beeRetaliateCd = c.species.retaliateCd ?? 7.0;
        }
      }
      return;
    }

    // Post-sting short retreat
    if (c.beeState === 'retreat') {
      c.statusTag = '🐝 Fly Back';
      steerTowardAngle(c, c.beeRetreatAng, speed * 1.15, dt, 1.4);
      c.beeActionTimer -= dt;
      if (c.beeActionTimer <= 0) {
        c.beeState = 'circle';
        c.beeHomeX = c.x;
        c.beeHomeY = c.y;
      }
      return;
    }

    // Default: Indefinite small-circle loop (clamped to current water level)
    const surfY = getWaterSurfaceY(state);
    const minHomeY = dryNow ? (state.bowl.bottomY - c.radius * 1.2) : Math.max(state.bowl.topY + c.radius + 18, surfY + c.radius + 18);
    const maxHomeY = state.bowl.bottomY - c.radius - 16;
    c.beeHomeY = Math.max(minHomeY, Math.min(maxHomeY, c.beeHomeY));
    const maxHomeHalfW = Math.max(10, getBowlHalfWidthAtY(state.bowl, c.beeHomeY) - c.radius - 26);
    c.beeHomeX = Math.max(state.bowl.cx - maxHomeHalfW, Math.min(state.bowl.cx + maxHomeHalfW, c.beeHomeX));

    const orbitR = c.species.orbitRadius ?? 22;
    const orbitW = c.species.orbitAngularSpeed ?? 2.6;
    c.beeOrbitAng = (c.beeOrbitAng + orbitW * dt) % (Math.PI * 2);
    const goalX = c.beeHomeX + Math.cos(c.beeOrbitAng) * orbitR;
    const goalY = c.beeHomeY + Math.sin(c.beeOrbitAng) * orbitR;
    const toGoal = Math.atan2(goalY - c.y, goalX - c.x);

    c.statusTag = c.species.teammateCdRate > 1.0 ? '🐝 Aura Loop' : '🐝 Loop';
    steerTowardAngle(c, toGoal, speed * 0.75, dt, 1.8);
    return;
  }

  // --- 7. DOG: Pack Instinct (pending review) ---
  if (instinct === 'dog') {
    const role = c.species.packRole || 'pursuit';
    let target = null;

    if (role === 'guard') {
      const woundedAlly = state.creatures.find(o => o.id !== c.id && o.team === c.team && o.hp > 0 && o.hp < o.maxHp * 0.85);
      if (woundedAlly) target = findNearestEnemy(state, woundedAlly, 220, false);
      if (!target) target = findNearestEnemy(state, c, 115, false);
      if (target) { c.statusTag = '🛡️ Guard'; pursueAndStrike(state, addLog, c, target, speed, dt, turnMult); return; }
    } else if (role === 'agile') {
      if (grudgeTarget && Math.hypot(grudgeTarget.x - c.x, grudgeTarget.y - c.y) < 130) {
        c.statusTag = '🐕 Snap'; pursueAndStrike(state, addLog, c, grudgeTarget, speed, dt, turnMult); return;
      }
      c.statusTag = '🐕 Chill';
      driftPeacefully(c, speed * 0.55, dt, turnMult);
      return;
    } else if (role === 'herd') {
      const nearbyFoe = findNearestEnemy(state, c, 165, false);
      if (nearbyFoe) {
        c.statusTag = '🐕 Herd';
        const dist = Math.hypot(nearbyFoe.x - c.x, nearbyFoe.y - c.y);
        const orbitAng = Math.atan2(nearbyFoe.y - c.y, nearbyFoe.x - c.x) + (dist < 62 ? 1.25 : 0.45);
        steerTowardAngle(c, orbitAng, speed * 0.9, dt, turnMult);
        if (dist < c.radius + nearbyFoe.radius + 14 && !isUnstoppable(nearbyFoe)) {
          const toCenter = Math.atan2(state.bowl.cy - nearbyFoe.y, state.bowl.cx - nearbyFoe.x);
          nearbyFoe.vx += Math.cos(toCenter) * 45 * dt * 10;
          nearbyFoe.vy += Math.sin(toCenter) * 45 * dt * 10;
        }
        return;
      }
      c.statusTag = c.packBoost ? '🐾 Pack' : '🐕 Herd';
      driftPeacefully(c, speed * 0.6, dt, turnMult);
      return;
    } else {
      target = findNearestEnemy(state, c, 185, false);
      if (!target && nearbyAllies.length > 0) target = findNearestEnemy(state, nearbyAllies[0], 170, false);
      if (target) {
        c.statusTag = c.packBoost ? '🐾 Pack Hunt' : '🐺 Hunt';
        pursueAndStrike(state, addLog, c, target, speed, dt, turnMult);
        return;
      }
    }

    c.statusTag = c.packBoost ? '🐾 Pack' : '🐕 Calm';
    if (nearbyAllies.length > 0 && Math.hypot(nearbyAllies[0].x - c.x, nearbyAllies[0].y - c.y) > 95) {
      steerTowardAngle(c, Math.atan2(nearbyAllies[0].y - c.y, nearbyAllies[0].x - c.x), speed * 0.65, dt, turnMult);
    } else {
      driftPeacefully(c, speed * 0.5, dt, turnMult);
    }
    return;
  }

  // --- 8. SNAKE: Coiled Warning (pending review) ---
  if (instinct === 'snake') {
    if (c.backoffTimer > 0) {
      c.statusTag = '🐍 Recoil';
      const near = findNearestEnemy(state, c, 130, false);
      const awayAng = near ? Math.atan2(c.y - near.y, c.x - near.x) : c.angle + Math.PI;
      steerTowardAngle(c, awayAng + Math.sin(state.elapsed * 7 + c.slitherPhase) * 0.45, speed * 0.85, dt, turnMult);
      return;
    }
    const intruder = findNearestEnemy(state, c, 115, false);
    if (intruder) {
      c.statusTag = '🐍 Strike';
      pursueAndStrike(state, addLog, c, intruder, speed, dt, turnMult, Math.sin(state.elapsed * 7 + c.slitherPhase) * 0.35);
    } else {
      c.statusTag = '🐍 Slither';
      c.wanderTimer -= dt;
      if (c.wanderTimer <= 0) { c.wanderAngle = Math.random() * Math.PI * 2; c.wanderTimer = 1.5 + Math.random() * 1.8; }
      const slitherAng = c.wanderAngle + Math.sin(state.elapsed * 6 + c.slitherPhase) * 0.5;
      steerTowardAngle(c, slitherAng, speed * 0.55, dt, turnMult);
    }
    return;
  }

  // --- 9. SHARK: Cruiser & Blood Frenzy (pending review) ---
  if (instinct === 'shark') {
    speed *= 1.10;
    const wounded = state.creatures
      .filter(o => o.team !== c.team && o.hp > 0 && o.hp < o.maxHp * 0.80)
      .sort((a, b) => a.hp - b.hp);

    if (wounded.length > 0) {
      c.frenzyActive = true;
      c.statusTag = '🦈 Frenzy';
      pursueAndStrike(state, addLog, c, wounded[0], speed * 1.35, dt, turnMult);
      return;
    }

    c.frenzyActive = false;
    c.statusTag = '🦈 Cruising';
    const bump = findNearestEnemy(state, c, c.radius + 32, !!c.species.electroSense);
    if (bump && Math.hypot(bump.x - c.x, bump.y - c.y) <= (c.species.biteRange + bump.radius)) {
      tryAttack(state, addLog, c, bump);
    }
    driftPeacefully(c, speed * 0.75, dt, turnMult);
    return;
  }

  // --- 10. OX: Calm Grazer & Stampede (pending review) ---
  if (instinct === 'ox') {
    let target = (c.provokedTimer > 0 && grudgeTarget) ? grudgeTarget : null;
    if (!target) {
      const ahead = findNearestEnemy(state, c, 210, false);
      if (ahead && Math.abs(angleDiff(Math.atan2(ahead.y - c.y, ahead.x - c.x), c.angle)) < 0.85) target = ahead;
    }

    if (target) {
      const desiredAng = Math.atan2(target.y - c.y, target.x - c.x);
      if (Math.abs(angleDiff(desiredAng, c.angle)) < 0.65 && !dryNow) {
        c.chargeMeter = Math.min(1, c.chargeMeter + dt / 2.0);
      } else {
        c.chargeMeter = Math.max(0, c.chargeMeter - dt * 0.7);
      }
      if (c.chargeMeter >= 0.85) {
        c.statusTag = '🐂 Charge!';
        pursueAndStrike(state, addLog, c, target, speed * 1.45, dt, 0.55);
      } else {
        c.statusTag = '🐂 Lining Up';
        steerTowardAngle(c, desiredAng, speed * 0.7, dt, turnMult);
      }
      return;
    }

    c.chargeMeter = Math.max(0, c.chargeMeter - dt * 0.9);
    c.statusTag = '🐂 Grazing';
    driftPeacefully(c, speed * 0.42, dt, turnMult);
    return;
  }

  c.statusTag = '';
  driftPeacefully(c, speed * 0.5, dt, turnMult);
}

function driftPeacefully(c, speed, dt, turnMult) {
  c.wanderTimer -= dt;
  if (c.wanderTimer <= 0) {
    c.wanderAngle = Math.random() * Math.PI * 2;
    c.wanderTimer = 1.6 + Math.random() * 2.2;
  }
  steerTowardAngle(c, c.wanderAngle, speed, dt, turnMult);
}

function pursueAndStrike(state, addLog, c, target, speed, dt, turnMult, angleOffset = 0) {
  const dist = Math.hypot(target.x - c.x, target.y - c.y);
  let desiredAng = Math.atan2(target.y - c.y, target.x - c.x) + angleOffset;
  if (c.scrambleTimer > 0) desiredAng += Math.sin(state.elapsed * 12) * 1.6;

  const idealDist = c.radius + target.radius + 8;
  const strikeReach = (c.species.biteRange || 34) + target.radius;

  if (dist > idealDist) steerTowardAngle(c, desiredAng, speed, dt, turnMult);
  else rotateToward(c, desiredAng, c.species.turnRate * turnMult * dt);

  if (dist <= strikeReach) tryAttack(state, addLog, c, target);
}

function findNearestEnemy(state, c, maxRange, ignoreStealth = false) {
  let best = null, bestDist = maxRange;
  for (const o of state.creatures) {
    if (o.id === c.id || o.team === c.team || o.hp <= 0) continue;
    if (o.stealthed && !ignoreStealth && Math.hypot(o.x - c.x, o.y - c.y) > 65) continue;
    const d = Math.hypot(o.x - c.x, o.y - c.y);
    if (d < bestDist) { bestDist = d; best = o; }
  }
  return best;
}

function rotateToward(c, targetAng, maxStep) {
  const diff = angleDiff(targetAng, c.angle);
  c.angle = Math.abs(diff) <= maxStep ? targetAng : c.angle + Math.sign(diff) * maxStep;
}

function steerTowardAngle(c, targetAng, speed, dt, turnMult = 1.0) {
  rotateToward(c, targetAng, c.species.turnRate * turnMult * dt);
  c.vx += Math.cos(c.angle) * speed * 3.2 * dt;
  c.vy += Math.sin(c.angle) * speed * 3.2 * dt;
}

function tryAttack(state, addLog, c, target) {
  if (c.atkCd > 0) return;
  const instinct = getActiveInstinctId(c);
  const baseCd = c.species.biteCd || 1.4;
  c.atkCd = (instinct === 'dog' && c.packBoost) ? baseCd * 0.85 : baseCd;
  c.swingAnim = 0.25;
  c.stealthed = false;

  const dist = Math.hypot(target.x - c.x, target.y - c.y);
  const reach = (c.species.biteRange || 34) + target.radius;
  spawnEffect(state, 'slash', c.x, c.y, { color: c.color, radius: reach * 0.65, angle: c.angle, life: 0.22 });

  if (dist <= reach) {
    resolveHit(state, addLog, c, target, {
      dmg: c.species.biteDmg || 28,
      isProjectile: false,
      kb: 48
    });
  }
}
