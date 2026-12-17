// js/engine/combat.js
import { constrainToBowl, getBowlHalfWidthAtY, getWaterSurfaceY } from './fish_bowl.js';
export { INSTINCT_DB } from '../../card/instinct/index.js';

const PUFFER_BOUNCE_SPEED = 240;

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
  if (c.quillCd === undefined) c.quillCd = 0;
  if (c.puffCd === undefined) c.puffCd = 0;
  if (c.evadeCd === undefined) c.evadeCd = 0;
  if (c.backoffTimer === undefined) c.backoffTimer = 0;
  if (c.provokedTimer === undefined) c.provokedTimer = 0;
  if (c.slowTimer === undefined) c.slowTimer = 0;
  if (c.venomTimer === undefined) c.venomTimer = 0;
  if (c.venomDps === undefined) c.venomDps = 0;

  // Mantis / Crocodile / CC fields
  if (c.skillCd === undefined) c.skillCd = 0;
  if (c.grappleTargetId === undefined) c.grappleTargetId = null;
  if (c.grappleTimer === undefined) c.grappleTimer = 0;
  if (c.grappleTickTimer === undefined) c.grappleTickTimer = 0;
  if (c.grabbedById === undefined) c.grabbedById = null;
  if (c.stunTimer === undefined) c.stunTimer = 0;
  if (c.deathRollTargetId === undefined) c.deathRollTargetId = null;
  if (c.deathRollTimer === undefined) c.deathRollTimer = 0;
  if (c.deathRollTickTimer === undefined) c.deathRollTickTimer = 0;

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

  // Pufferfish fields
  if (c.pufferBouncing === undefined) c.pufferBouncing = false;
  if (c.pufferBouncesLeft === undefined) c.pufferBouncesLeft = 0;
  if (c.pufferWallCd === undefined) c.pufferWallCd = 0;
  if (c.pufferHitMap === undefined) c.pufferHitMap = {};
  if (c.pctPoisonTimer === undefined) c.pctPoisonTimer = 0;
  if (c.pctPoisonDps === undefined) c.pctPoisonDps = 0;
}

function isUnstoppable(c) {
  return getActiveInstinctId(c) === 'deer' && c.deerChargeTimer > 0 && c.species.hitChargeUnstoppable !== false;
}

function releaseHoldBy(state, holder, applyMantisCd = false) {
  if (holder.grappleTargetId) {
    const v = state.creatures.find(o => o.id === holder.grappleTargetId);
    if (v && v.grabbedById === holder.id) v.grabbedById = null;
    holder.grappleTargetId = null;
    holder.grappleTimer = 0;
    if (applyMantisCd) holder.skillCd = holder.species.skillCd ?? 12.0;
  }
  if (holder.deathRollTargetId) {
    const v = state.creatures.find(o => o.id === holder.deathRollTargetId);
    if (v && v.grabbedById === holder.id) v.grabbedById = null;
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
    holder.skillCd = holder.species.skillCd ?? 12.0;
  }
  if (holder.deathRollTargetId === victim.id) {
    holder.deathRollTargetId = null;
    holder.deathRollTimer = 0;
  }
}

function isInCrocVision(c, target) {
  const range = (c.species.visionRange ?? 115) + target.radius;
  const dist = Math.hypot(target.x - c.x, target.y - c.y);
  if (dist > range) return false;
  const angTo = Math.atan2(target.y - c.y, target.x - c.x);
  const fwdHalf = c.species.visionForwardHalfAngle ?? 0.55;
  const upHalf = c.species.visionUpwardHalfAngle ?? 0.65;
  const inForward = Math.abs(angleDiff(angTo, c.angle)) <= fwdHalf;
  const inUpward = Math.abs(angleDiff(angTo, -Math.PI / 2)) <= upHalf; // -Y is up in canvas
  return inForward || inUpward;
}

function triggerHedgehogCurl(state, target, attacker, dmg, isProjectile) {
  if (target.curledTimer <= 0) target.curledTimer = target.species.fastUncurl ? 1.8 : 3.0;
  if (!isProjectile && attacker && attacker.hp > 0 && target.quillCd <= 0) {
    target.quillCd = 0.9;
    const qDmg = target.species.quillDmg || 22;
    const qKb = target.species.quillKb || 95;
    attacker.hp -= qDmg;
    attacker.hitFlash = 0.14;
    if (!isUnstoppable(attacker)) {
      const pushAng = Math.atan2(attacker.y - target.y, attacker.x - target.x);
      attacker.vx += Math.cos(pushAng) * qKb;
      attacker.vy += Math.sin(pushAng) * qKb;
    }
    spawnEffect(state, 'text', attacker.x, attacker.y - attacker.radius, { text: `-${qDmg} 🦔`, color: '#78716c', life: 0.6 });
    return true;
  }
  return false;
}

function triggerPufferBounce(state, target, attacker, hitInfo) {
  if (target.pufferBouncing || target.puffCd > 0) return false;
  const bounceCount = target.species.bounceCount ?? 3;
  const cd = target.species.puffCd ?? 20.0;

  // Release any Mantis/Gharial hold when Pufferfish pops into a ricochet bounce
  releaseAnyHolderOf(state, target);

  let launchAng;
  if (hitInfo.projRef) {
    launchAng = Math.atan2(hitInfo.projRef.vy, hitInfo.projRef.vx);
  } else if (attacker) {
    launchAng = Math.atan2(target.y - attacker.y, target.x - attacker.x);
  } else {
    launchAng = Math.random() * Math.PI * 2;
  }

  target.pufferBouncing = true;
  target.pufferBouncesLeft = bounceCount;
  target.pufferWallCd = 0.14;
  target.pufferHitMap = {};
  target.puffedTimer = 6.0; // inflated visual kept active until bounce ends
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

  // Reflect pufferfish cleanly away from the bumped Sphish
  puffer.vx = -nx * PUFFER_BOUNCE_SPEED;
  puffer.vy = -ny * PUFFER_BOUNCE_SPEED;
  puffer.pufferBouncesLeft -= 1;

  spawnEffect(state, 'ring', (puffer.x + other.x) * 0.5, (puffer.y + other.y) * 0.5, { color: '#facc15', radius: 18, life: 0.28 });

  // Poison & optional knockback against opponents only
  if (other.team !== puffer.team && other.hp > 0) {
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

    // Porcupinefish short-distance knockback on bounce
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
  const minY = state.phase === 'DRY_FINALE'
    ? (bottomY - c.radius * 1.4)
    : Math.max(topY + c.radius, surfY + c.radius * 0.45);
  const maxY = bottomY - c.radius;
  const halfW = Math.max(0, getBowlHalfWidthAtY(state.bowl, c.y) - c.radius - 4);

  let bounced = false;

  if (c.y >= maxY && c.vy > 0) {
    c.y = maxY;
    c.vy = -Math.abs(c.vy);
    bounced = true;
  } else if (c.y <= minY && c.vy < 0) {
    c.y = minY;
    c.vy = Math.abs(c.vy);
    bounced = true;
  } else if ((c.x <= cx - halfW && c.vx < 0) || (c.x >= cx + halfW && c.vx > 0)) {
    c.x = c.x < cx ? (cx - halfW) : (cx + halfW);
    const dx = cx - c.x;
    const dy = cy - c.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = dx / len;
    const ny = dy / len;
    const dot = c.vx * nx + c.vy * ny;
    if (dot < 0) {
      c.vx -= 2 * dot * nx;
      c.vy -= 2 * dot * ny;
    } else {
      c.vx = -c.vx;
    }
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

export function resolveHit(state, addLog, attacker, target, hitInfo) {
  if (!target || target.hp <= 0) return { hit: false, negated: false, dmg: 0 };

  ensureInstinctFields(target);
  if (attacker) ensureInstinctFields(attacker);

  const targetInstinct = getActiveInstinctId(target);
  const attackerInstinct = attacker ? getActiveInstinctId(attacker) : null;
  const equipOn = !!state.equipCardsEnabled;

  // Step 0: Mouse-Deer Evasion (chance to evade any form of attack)
  if (targetInstinct === 'deer' && target.species.evadeChance > 0) {
    const active = target.species.evadeScope !== 'charging_only' || target.deerChargeTimer > 0;
    if (active && Math.random() < target.species.evadeChance) {
      spawnEffect(state, 'text', target.x, target.y - target.radius - 10, { text: '💨 EVADE!', color: '#0284c7', life: 0.65 });
      return { hit: false, negated: true, dmg: 0 };
    }
  }

  // Step 1: Rubber Shield (only when Attack/Defense cards enabled)
  if (equipOn && hitInfo.isProjectile && target.defense.id === 'rubber' && Math.random() < 0.25) {
    spawnEffect(state, 'ring', target.x, target.y, { color: '#facc15', radius: target.radius + 16, life: 0.4 });
    spawnEffect(state, 'text', target.x, target.y - target.radius - 10, { text: 'REFLECT!', color: '#ca8a04', life: 0.8 });
    addLog(`🟡 ${target.species.name}'s Rubber Shield reflected a projectile!`, 'text-amber-600');
    if (hitInfo.projRef) {
      hitInfo.projRef.owner = target;
      hitInfo.projRef.team = target.team;
      hitInfo.projRef.vx = -hitInfo.projRef.vx * 1.1;
      hitInfo.projRef.vy = -hitInfo.projRef.vy * 1.1;
    }
    return { hit: false, negated: true, dmg: 0 };
  }

  // Step 2: Forward / Backward Warp Shield
  if (equipOn && !hitInfo.isProjectile && attacker && (target.defense.id === 'fwd_warp' || target.defense.id === 'bwd_warp') && Math.random() < 0.10) {
    releaseHoldBy(state, attacker, true);
    const dir = target.defense.id === 'fwd_warp' ? 1 : -1;
    const warpDist = target.radius + attacker.radius + 44;
    attacker.x = target.x + Math.cos(target.angle) * warpDist * dir;
    attacker.y = target.y + Math.sin(target.angle) * warpDist * dir;
    constrainToBowl(state, attacker);
    const col = dir === 1 ? '#06b6d4' : '#a855f7';
    spawnEffect(state, 'ring', attacker.x, attacker.y, { color: col, radius: 30, life: 0.45 });
    spawnEffect(state, 'text', target.x, target.y - target.radius - 10, { text: '🌀 WARPED!', color: col, life: 0.85 });
    attacker.statusTag = '🌀 Warped';
    addLog(`🌀 ${target.species.name}'s ${target.defense.name} warped ${attacker.species.name}!`, 'text-purple-600');
    return { hit: false, negated: true, dmg: 0 };
  }

  // Step 3: Ice Shield
  if (equipOn && target.defense.id === 'ice' && Math.random() < 0.05 && attacker && !isUnstoppable(attacker)) {
    attacker.frozenTimer = Math.max(attacker.frozenTimer, 0.5);
    attacker.statusTag = '🧊 Frozen';
    releaseHoldBy(state, attacker, true);
    spawnEffect(state, 'ring', attacker.x, attacker.y, { color: '#67e8f9', radius: attacker.radius + 14, life: 0.5 });
    spawnEffect(state, 'text', attacker.x, attacker.y - attacker.radius - 10, { text: '🧊 FROZEN', color: '#0891b2', life: 0.7 });
    addLog(`🧊 ${target.species.name}'s Ice Shield froze ${attacker.species.name} for 0.5s!`, 'text-cyan-600');
  }

  // Step 4: Damage & On-Hit Effects
  if (target.species.preCurl && !target.preCurlUsed && target.curledTimer <= 0) {
    target.preCurlUsed = true;
    target.curledTimer = 3.0;
    spawnEffect(state, 'text', target.x, target.y - target.radius - 8, { text: '🦔 PRE-CURL!', color: '#57534e', life: 0.7 });
  }

  let dmg = hitInfo.dmg;
  let kbVal = hitInfo.kb ?? 45;

  // Shark Blood Frenzy bonus damage
  if (attacker && attackerInstinct === 'shark' && attacker.frenzyActive) {
    dmg *= 1 + (attacker.species.frenzyBonus || 0.25);
  }

  // Ox Stampede Gore Impact
  if (attacker && attackerInstinct === 'ox' && !hitInfo.isProjectile && attacker.chargeMeter >= 0.85) {
    const goreDmg = attacker.species.chargeDmg || 26;
    const goreKb = attacker.species.chargeKb || 140;
    dmg += goreDmg;
    kbVal += goreKb;
    attacker.chargeMeter = 0;
    attacker.provokedTimer = 0;
    spawnEffect(state, 'ring', target.x, target.y, { color: '#f59e0b', radius: target.radius + 20, life: 0.45 });
    spawnEffect(state, 'text', target.x, target.y - target.radius - 18, { text: '💥 GORE!', color: '#d97706', life: 0.8 });
    addLog(`🐂 ${attacker.species.name} landed a Stampede Gore on ${target.species.name}!`, 'text-amber-700');
  }

  let dr = target.species.dr ?? (targetInstinct === 'crocodile' ? 0.10 : 0);
  if (target.curledTimer > 0) dr += 0.35;

  // Ox frontal DR while charging
  if (targetInstinct === 'ox' && target.chargeMeter >= 0.85 && attacker) {
    const toAtk = Math.atan2(attacker.y - target.y, attacker.x - target.x);
    if (Math.abs(angleDiff(toAtk, target.angle)) < Math.PI * 0.5) dr += 0.25;
  }

  if (hitInfo.pierceDr) dr = Math.max(0, dr * (1 - hitInfo.pierceDr));

  const targetSpeed = Math.hypot(target.vx, target.vy);
  if (hitInfo.bonusStill && (targetSpeed < 16 || target.curledTimer > 0)) dmg *= hitInfo.bonusStill;

  dmg = Math.max(3, Math.round(dmg * (1 - Math.min(0.75, dr))));
  target.hp -= dmg;
  target.hitFlash = 0.16;
  target.stealthed = false;
  target.idleTime = 0;

  spawnEffect(state, 'text', target.x + (Math.random() - 0.5) * 14, target.y - target.radius - 4, {
    text: `-${dmg}`, color: '#e11d48', life: 0.65
  });

  if (hitInfo.burn) target.burnTimer = Math.max(target.burnTimer, hitInfo.burn);
  if (hitInfo.scramble) target.scrambleTimer = Math.max(target.scrambleTimer, hitInfo.scramble);

  // Snake Venomous Coil
  if (attacker && attackerInstinct === 'snake') {
    const vDur = attacker.species.venomDur || 3.5;
    const vDps = attacker.species.venomDps || 9;
    const sDur = attacker.species.constrict ? 2.5 : 1.5;
    target.venomTimer = Math.max(target.venomTimer, vDur);
    target.venomDps = Math.max(target.venomDps || 0, vDps);
    target.slowTimer = Math.max(target.slowTimer, sDur);
    attacker.backoffTimer = 0.75;
    spawnEffect(state, 'text', target.x, target.y - target.radius - 16, { text: '☠️ VENOM', color: '#16a34a', life: 0.7 });
  }

  // Pushback (blocked when target is an unstoppable charging Deer)
  if (attacker && kbVal && !isUnstoppable(target)) {
    const ang = Math.atan2(target.y - attacker.y, target.x - attacker.x);
    const kbMult = target.species.kbMult || 1.0;
    target.vx += Math.cos(ang) * kbVal * kbMult;
    target.vy += Math.sin(ang) * kbVal * kbMult;
  }

  // Deer reactive post-hit charge / Moose 50% retaliate charge
  if (target.hp > 0 && targetInstinct === 'deer' && !hitInfo.fromDeerCharge) {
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
      target.deerHitOriginX = attacker ? attacker.x : (hitInfo.projRef ? hitInfo.projRef.x : target.x - Math.cos(target.angle) * 20);
      target.deerHitOriginY = attacker ? attacker.y : (hitInfo.projRef ? hitInfo.projRef.y : target.y - Math.sin(target.angle) * 20);
      target.deerHitWindowTimer = target.species.hitChargeWindow ?? 8.0;
    }
  }

  // Provocation triggers
  if (attacker && targetInstinct === 'bee') {
    target.grudgeId = attacker.id;
  }
  if (attacker && targetInstinct === 'ox') {
    target.provokedTimer = 5.0;
    target.grudgeId = attacker.id;
  }
  if (attacker && targetInstinct === 'dog' && target.species.packRole === 'agile' && target.evadeCd <= 0 && target.hp > 0) {
    target.evadeCd = 4.0;
    target.grudgeId = attacker.id;
    const sideAng = target.angle + (Math.random() < 0.5 ? Math.PI / 2 : -Math.PI / 2);
    target.vx += Math.cos(sideAng) * 140;
    target.vy += Math.sin(sideAng) * 140;
    spawnEffect(state, 'text', target.x, target.y - target.radius - 14, { text: '💨 EVADE', color: '#ea580c', life: 0.65 });
  }

  // Hedgehog Quill Fortress recoil
  if (targetInstinct === 'hedgehog') {
    const didRecoil = triggerHedgehogCurl(state, target, attacker, dmg, hitInfo.isProjectile);
    if (didRecoil && attacker && attacker.hp <= 0) handleKO(state, addLog, attacker, target);
  }

  // Pufferfish Ricochet Toxin Bounce (triggered on taking a hit, 20s CD)
  if (target.hp > 0 && targetInstinct === 'pufferfish' && dmg > 0) {
    triggerPufferBounce(state, target, attacker, hitInfo);
  }

  if (target.hp <= 0) handleKO(state, addLog, target, attacker);
  return { hit: true, negated: false, dmg };
}

export function handleKO(state, addLog, victim, killer) {
  releaseHoldBy(state, victim, false);
  releaseAnyHolderOf(state, victim);
  spawnEffect(state, 'ring', victim.x, victim.y, { color: '#f43f5e', radius: victim.radius * 1.8, life: 0.5 });

  if (getActiveInstinctId(victim) === 'bee' && killer && killer.hp > 0) {
    const stingDmg = 85;
    killer.hp -= stingDmg;
    killer.hitFlash = 0.2;
    if (!isUnstoppable(killer)) {
      const ang = Math.atan2(killer.y - victim.y, killer.x - victim.x);
      killer.vx += Math.cos(ang) * 90;
      killer.vy += Math.sin(ang) * 90;
    }
    spawnEffect(state, 'text', killer.x, killer.y - killer.radius - 12, { text: `🐝 FINAL STING -${stingDmg}!`, color: '#ea580c', life: 1.0 });
    addLog(`🐝 ${victim.species.name} delivered a Final Sting (-${stingDmg}) to ${killer.species.name}!`, 'text-orange-600');
    if (killer.hp <= 0) handleKO(state, addLog, killer, null);
  }

  if (killer && killer.hp > 0) {
    killer.hp = Math.min(killer.maxHp, killer.hp + 80);
    killer.exp += 1;
    spawnEffect(state, 'text', killer.x, killer.y - killer.radius - 18, { text: '+80 HP  +1 EXP', color: '#10b981', life: 0.9 });

    if ((killer.level === 1 && killer.exp >= 2) || (killer.level === 2 && killer.exp >= 5)) {
      killer.level += 1;
      killer.maxHp += 100;
      killer.hp = Math.min(killer.maxHp, killer.hp + 100);
      killer.baseRadius *= 1.15;
      spawnEffect(state, 'ring', killer.x, killer.y, { color: '#10b981', radius: killer.baseRadius * 2.0, life: 0.6 });
      addLog(`⭐ ${killer.species.name} (Team ${killer.team}) leveled up to Lv.${killer.level}!`, 'text-emerald-600 font-bold');
    } else {
      addLog(`💥 ${killer.species.name} KO'd ${victim.species.name}!`, 'text-rose-600');
    }
  }
}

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

  if (state.phase === 'DRAINING') {
    state.elapsed += stepDt;
    state.waterLevel = Math.max(0, 1 - state.elapsed / state.drainDuration);

    if (Math.random() < 0.35 * state.speedMult && state.waterLevel > 0.05) {
      const { cx, bottomY } = state.bowl;
      state.bubbles.push({
        x: cx + (Math.random() - 0.5) * 44,
        y: bottomY - 26 - Math.random() * 40,
        r: 1.8 + Math.random() * 2.2,
        vx: 0, vy: 42 + Math.random() * 25, life: 0.7, isDrain: true
      });
    }

    if (state.waterLevel <= 0) {
      state.phase = 'DRY_FINALE';
      state.finaleTimer = 10.0;
      addLog('🚨 WATER 0% — 10-SECOND DRY FLOOR FINALE! All Sphish stranded together!', 'text-rose-600 font-extrabold');
    }
  } else if (state.phase === 'DRY_FINALE') {
    state.finaleTimer = Math.max(0, state.finaleTimer - stepDt);
    if (state.finaleTimer <= 0) { finishMatch(); return; }
  }

  for (let i = state.tapSpots.length - 1; i >= 0; i--) {
    state.tapSpots[i].timer -= stepDt;
    if (state.tapSpots[i].timer <= 0) state.tapSpots.splice(i, 1);
  }

  const drainProgress = 1 - state.waterLevel;
  const { cx, bottomY } = state.bowl;

  for (const c of state.creatures) {
    if (c.hp <= 0) continue;
    ensureInstinctFields(c);

    if (c.hitFlash > 0) c.hitFlash -= stepDt;
    if (c.swingAnim > 0) c.swingAnim -= stepDt;
    if (c.atkCd > 0) c.atkCd -= stepDt;
    if (c.skillCd > 0) c.skillCd = Math.max(0, c.skillCd - stepDt);
    if (c.puffCd > 0) c.puffCd = Math.max(0, c.puffCd - stepDt);
    if (c.pufferWallCd > 0) c.pufferWallCd -= stepDt;
    if (c.quillCd > 0) c.quillCd -= stepDt;
    if (c.curledTimer > 0) c.curledTimer -= stepDt;
    if (c.puffedTimer > 0) c.puffedTimer -= stepDt;
    if (c.frozenTimer > 0) c.frozenTimer -= stepDt;
    if (c.stunTimer > 0) c.stunTimer -= stepDt;
    if (c.scrambleTimer > 0) c.scrambleTimer -= stepDt;
    if (c.recoveryTimer > 0) c.recoveryTimer -= stepDt;
    if (c.hopCd > 0) c.hopCd -= stepDt;
    if (c.slowTimer > 0) c.slowTimer -= stepDt;
    if (c.evadeCd > 0) c.evadeCd -= stepDt;
    if (c.backoffTimer > 0) c.backoffTimer -= stepDt;
    if (c.provokedTimer > 0) c.provokedTimer -= stepDt;
    if (c.sightEscapeCd > 0) c.sightEscapeCd = Math.max(0, c.sightEscapeCd - stepDt);
    if (c.sightEscapeTimer > 0) c.sightEscapeTimer = Math.max(0, c.sightEscapeTimer - stepDt);
    if (c.deerHitWindowTimer > 0) c.deerHitWindowTimer = Math.max(0, c.deerHitWindowTimer - stepDt);
    if (c.deerChargeCd > 0) c.deerChargeCd = Math.max(0, c.deerChargeCd - stepDt);
    if (c.deerChargeHitCd > 0) c.deerChargeHitCd = Math.max(0, c.deerChargeHitCd - stepDt);

    if (c.burnTimer > 0) {
      c.burnTimer -= stepDt;
      c.hp -= 12 * stepDt;
      if (c.hp <= 0) { handleKO(state, addLog, c, null); continue; }
    }

    if (c.venomTimer > 0) {
      c.venomTimer -= stepDt;
      c.hp -= (c.venomDps || 9) * stepDt;
      if (c.hp <= 0) { handleKO(state, addLog, c, null); continue; }
    }

    if (c.pctPoisonTimer > 0) {
      c.pctPoisonTimer -= stepDt;
      c.hp -= (c.pctPoisonDps || 0) * stepDt;
      if (c.hp <= 0) { handleKO(state, addLog, c, null); continue; }
    }

    // Visual swell when bouncing/puffed
    c.radius = (c.puffedTimer > 0 || c.pufferBouncing) ? c.baseRadius * 1.48 : c.baseRadius;

    // Pinned by Mantis or Gharial Death Roll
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

    // Gentle drain pull / dry finale gravity (skipped during active Pufferfish bounce)
    if (!c.pufferBouncing) {
      if (state.phase === 'DRAINING') {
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

    if (c.pufferBouncing) {
      c.statusTag = `🎈 Bounce (${c.pufferBouncesLeft})`;
    } else if (c.frozenTimer > 0) {
      releaseHoldBy(state, c, true);
      c.statusTag = '🧊 Frozen';
      c.vx *= 0.85; c.vy *= 0.85;
    } else if (c.stunTimer > 0) {
      releaseHoldBy(state, c, true);
      c.statusTag = '💫 Stunned';
      c.vx *= 0.85; c.vy *= 0.85;
    } else if (c.curledTimer > 0) {
      c.statusTag = '🦔 Curled';
      c.vx *= 0.88; c.vy *= 0.88;
    } else if (c.recoveryTimer > 0) {
      c.statusTag = '😮‍💨 Pause';
      c.vx *= 0.90; c.vy *= 0.90;
    } else {
      runCreatureAI(state, addLog, c, stepDt, drainProgress);
    }

    c.x += c.vx * stepDt;
    c.y += c.vy * stepDt;

    if (c.pufferBouncing) {
      handlePufferWallBounce(state, c);
    } else {
      const drag = state.phase === 'DRY_FINALE' ? 0.82 : 0.93;
      c.vx *= Math.pow(drag, stepDt * 60);
      c.vy *= Math.pow(drag, stepDt * 60);
    }

    if (c.species.camo) {
      if (Math.hypot(c.vx, c.vy) < 18) {
        c.idleTime += stepDt;
        if (c.idleTime >= 10) c.stealthed = true;
      } else { c.idleTime = 0; c.stealthed = false; }
      if (c.stealthed) c.statusTag = '🌿 Camo';
    }
    constrainToBowl(state, c);
  }

  // Soft circle separation + physical bump instinct triggers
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

        // Pufferfish active bounce counts wall or ANY Sphish (ally or opponent)
        if (a.pufferBouncing && b.hp > 0) applyPufferBounceHit(state, addLog, a, b, nx, ny);
        if (b.pufferBouncing && a.hp > 0) applyPufferBounceHit(state, addLog, b, a, -nx, -ny);

        if (a.team !== b.team) {
          // Deer charging contact (antler damage or Moose retaliate push)
          if (a.hp > 0 && b.hp > 0 && instA === 'deer' && a.deerChargeTimer > 0 && a.deerChargeHitCd <= 0) {
            a.deerChargeHitCd = 0.75;
            if (a.deerRetaliating) {
              const push = a.species.retaliatePushForce ?? 110;
              if (!isUnstoppable(b)) {
                b.vx += nx * push * (b.species.kbMult || 1.0);
                b.vy += ny * push * (b.species.kbMult || 1.0);
              }
              a.deerChargeTimer = 0;
              a.deerRetaliating = false;
              spawnEffect(state, 'text', b.x, b.y - b.radius - 10, { text: '🫎 SHOVE!', color: '#57534e', life: 0.6 });
            } else if ((a.species.hitChargeDmg ?? 16) > 0) {
              resolveHit(state, addLog, a, b, {
                dmg: a.species.hitChargeDmg ?? 16,
                isProjectile: false,
                kb: 40,
                fromDeerCharge: true
              });
            }
          }
          if (a.hp > 0 && b.hp > 0 && instB === 'deer' && b.deerChargeTimer > 0 && b.deerChargeHitCd <= 0) {
            b.deerChargeHitCd = 0.75;
            if (b.deerRetaliating) {
              const push = b.species.retaliatePushForce ?? 110;
              if (!isUnstoppable(a)) {
                a.vx -= nx * push * (a.species.kbMult || 1.0);
                a.vy -= ny * push * (a.species.kbMult || 1.0);
              }
              b.deerChargeTimer = 0;
              b.deerRetaliating = false;
              spawnEffect(state, 'text', a.x, a.y - a.radius - 10, { text: '🫎 SHOVE!', color: '#57534e', life: 0.6 });
            } else if ((b.species.hitChargeDmg ?? 16) > 0) {
              resolveHit(state, addLog, b, a, {
                dmg: b.species.hitChargeDmg ?? 16,
                isProjectile: false,
                kb: 40,
                fromDeerCharge: true
              });
            }
          }

          // Bump-triggered Hedgehog curl + recoil
          if (a.hp > 0 && b.hp > 0 && instA === 'hedgehog') {
            const ko = triggerHedgehogCurl(state, a, b, 0, false);
            if (ko && b.hp <= 0) handleKO(state, addLog, b, a);
          }
          if (a.hp > 0 && b.hp > 0 && instB === 'hedgehog') {
            const ko = triggerHedgehogCurl(state, b, a, 0, false);
            if (ko && a.hp <= 0) handleKO(state, addLog, a, b);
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

  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const p = state.projectiles[i];
    p.x += p.vx * stepDt; p.y += p.vy * stepDt; p.life -= stepDt;
    let hit = false;
    for (const c of state.creatures) {
      if (c.team === p.team || c.hp <= 0) continue;
      if (Math.hypot(c.x - p.x, c.y - p.y) < c.radius + p.r) {
        resolveHit(state, addLog, p.owner, c, { dmg: p.dmg, isProjectile: true, kb: p.kb, scramble: p.scramble, projRef: p });
        if (p.team !== c.team) hit = true;
        break;
      }
    }
    const halfW = getBowlHalfWidthAtY(state.bowl, p.y);
    if (hit || p.life <= 0 || Math.abs(p.x - state.bowl.cx) > halfW || p.y > state.bowl.bottomY) {
      state.projectiles.splice(i, 1);
    }
  }

  for (let i = state.bubbles.length - 1; i >= 0; i--) {
    const b = state.bubbles[i];
    b.x += b.vx * stepDt; b.y += b.vy * stepDt; b.life -= stepDt;
    if (b.life <= 0 || (!b.isDrain && b.y < getWaterSurfaceY(state))) state.bubbles.splice(i, 1);
  }
  for (let i = state.effects.length - 1; i >= 0; i--) {
    state.effects[i].life -= stepDt;
    if (state.effects[i].life <= 0) state.effects.splice(i, 1);
  }
}

function runCreatureAI(state, addLog, c, dt, drainProgress) {
  const instinct = getActiveInstinctId(c);
  const equipOn = !!state.equipCardsEnabled;
  let speed = c.species.speed;
  let turnMult = 1.0;

  if (equipOn && c.defense.id === 'nil') speed *= 1.10;
  if (c.puffedTimer > 0 && !c.pufferBouncing) speed *= 0.40;
  if (c.slowTimer > 0) speed *= 0.60;
  else if (c.venomTimer > 0) speed *= 0.75;
  if (state.phase === 'DRY_FINALE') speed *= 0.25;

  // Bee Swarm Bond
  if (instinct === 'bee' || c.species.swarmBond) {
    const hasAlly = state.creatures.some(o => o.id !== c.id && o.team === c.team && o.hp > 0 && Math.hypot(o.x - c.x, o.y - c.y) < 120);
    if (hasAlly) speed *= 1.20;
  }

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

  const engageRange = (target) => {
    const atkRange = equipOn ? Math.max(c.attack.range, c.species.biteRange) : c.species.biteRange;
    return atkRange + target.radius;
  };

  // --- 1. MANTIS: Raptorial Ambush Hold (strict forward strike vision; 8s hold; 12s CD) ---
  if (instinct === 'mantis') {
    // Active hold & continuous bite ticks
    if (c.grappleTargetId) {
      const victim = state.creatures.find(o => o.id === c.grappleTargetId && o.hp > 0);
      if (!victim) {
        releaseHoldBy(state, c, true);
        return;
      }
      c.statusTag = `🌿 Bite (${c.grappleTimer.toFixed(1)}s)`;
      c.vx *= 0.72;
      c.vy *= 0.72;

      const holdDist = c.radius + victim.radius + 2;
      victim.x = c.x + Math.cos(c.angle) * holdDist;
      victim.y = c.y + Math.sin(c.angle) * holdDist;
      victim.vx = 0;
      victim.vy = 0;
      victim.grabbedById = c.id;

      c.grappleTickTimer -= dt;
      if (c.grappleTickTimer <= 0) {
        c.grappleTickTimer = c.species.holdTickInterval ?? 1.0;
        c.swingAnim = 0.2;
        const res = resolveHit(state, addLog, c, victim, {
          dmg: c.species.holdTickDmg ?? 22,
          isProjectile: false,
          kb: 0
        });
        if (res.negated) {
          releaseHoldBy(state, c, true);
          return;
        }
      }

      c.grappleTimer -= dt;
      if (c.grappleTimer <= 0 || victim.hp <= 0) {
        releaseHoldBy(state, c, true);
        c.statusTag = '⏳ CD';
      }
      return;
    }

    // Strict forward strike cone vision only (no chasing outside strike range)
    const strikeRange = c.species.strikeRange ?? 45;
    const halfCone = c.species.visionHalfAngle ?? 0.62;
    let inCone = null;
    let bestDist = Infinity;
    for (const o of state.creatures) {
      if (o.id === c.id || o.team === c.team || o.hp <= 0) continue;
      if (o.stealthed && Math.hypot(o.x - c.x, o.y - c.y) > strikeRange) continue;
      const d = Math.hypot(o.x - c.x, o.y - c.y);
      if (d > strikeRange + o.radius) continue;
      const angTo = Math.atan2(o.y - c.y, o.x - c.x);
      if (Math.abs(angleDiff(angTo, c.angle)) <= halfCone && d < bestDist) {
        bestDist = d;
        inCone = o;
      }
    }

    if (inCone && c.skillCd <= 0 && !inCone.grabbedById) {
      const angTo = Math.atan2(inCone.y - c.y, inCone.x - c.x);
      c.angle = angTo;
      const res = resolveHit(state, addLog, c, inCone, {
        dmg: c.species.holdTickDmg ?? 22,
        isProjectile: false,
        kb: 0
      });
      if (res.negated || inCone.hp <= 0 || isUnstoppable(inCone)) {
        c.skillCd = c.species.skillCd ?? 12.0;
      } else {
        c.grappleTargetId = inCone.id;
        c.grappleTimer = c.species.holdDuration ?? 8.0;
        c.grappleTickTimer = c.species.holdTickInterval ?? 1.0;
        inCone.grabbedById = c.id;
        c.statusTag = '🌿 GRAB!';
      }
      return;
    }

    if (inCone && equipOn && c.atkCd <= 0) {
      tryAttack(state, addLog, c, inCone);
    }

    c.statusTag = c.skillCd > 0 ? `⏳ ${c.skillCd.toFixed(0)}s` : '👀 Watching';
    driftPeacefully(c, speed * 0.45, dt, turnMult);
    return;
  }

  // --- 2. CROCODILE: Short-Range Ambush (10% DR; forward+upward vision; heavy snap; 25s CD) ---
  if (instinct === 'crocodile') {
    // Gharial active death roll
    if (c.deathRollTargetId) {
      const victim = state.creatures.find(o => o.id === c.deathRollTargetId && o.hp > 0);
      if (!victim) {
        releaseHoldBy(state, c, false);
        return;
      }
      const drSpec = c.species.deathRoll || { duration: 1.5, ticks: 3, tickDmg: 15, spinRate: 10.0 };
      c.statusTag = '🐊 ROLL!';
      c.vx *= 0.7;
      c.vy *= 0.7;
      c.angle += (drSpec.spinRate ?? 10.0) * dt;
      const holdDist = c.radius + victim.radius + 1;
      victim.x = c.x + Math.cos(c.angle) * holdDist;
      victim.y = c.y + Math.sin(c.angle) * holdDist;
      victim.vx = 0;
      victim.vy = 0;
      victim.grabbedById = c.id;

      c.deathRollTickTimer -= dt;
      if (c.deathRollTickTimer <= 0) {
        c.deathRollTickTimer = (drSpec.duration ?? 1.5) / (drSpec.ticks ?? 3);
        const res = resolveHit(state, addLog, c, victim, {
          dmg: drSpec.tickDmg ?? 15,
          isProjectile: false,
          kb: 0
        });
        if (res.negated) {
          releaseHoldBy(state, c, false);
          return;
        }
      }

      c.deathRollTimer -= dt;
      if (c.deathRollTimer <= 0 || victim.hp <= 0) {
        releaseHoldBy(state, c, false);
      }
      return;
    }

    // Find closest visible opponent in short forward + upward vision zone
    let target = null;
    let bestDist = Infinity;
    for (const o of state.creatures) {
      if (o.id === c.id || o.team === c.team || o.hp <= 0) continue;
      if (o.stealthed && Math.hypot(o.x - c.x, o.y - c.y) > 50) continue;
      if (isInCrocVision(c, o)) {
        const d = Math.hypot(o.x - c.x, o.y - c.y);
        if (d < bestDist) { bestDist = d; target = o; }
      }
    }

    if (target) {
      const angTo = Math.atan2(target.y - c.y, target.x - c.x);
      const snapRange = (c.species.snapRange ?? 38) + target.radius;

      if (c.skillCd <= 0) {
        c.statusTag = '🐊 Stalking';
        // Very slow short-range chase
        steerTowardAngle(c, angTo, speed, dt, turnMult);
        if (bestDist <= snapRange) {
          c.statusTag = '🐊 SNAP!';
          c.skillCd = c.species.skillCd ?? 25.0;
          const lungeForce = c.species.lunge ?? 110;
          c.vx += Math.cos(c.angle) * lungeForce;
          c.vy += Math.sin(c.angle) * lungeForce;
          c.swingAnim = 0.3;
          const res = resolveHit(state, addLog, c, target, {
            dmg: c.species.snapDmg ?? c.species.biteDmg ?? 90,
            isProjectile: false,
            kb: (c.species.deathRoll || c.species.snapStunDur) ? 0 : 65
          });
          if (!res.negated && target.hp > 0 && !isUnstoppable(target)) {
            if (c.species.snapStunDur) {
              target.stunTimer = Math.max(target.stunTimer, c.species.snapStunDur);
              spawnEffect(state, 'text', target.x, target.y - target.radius - 14, {
                text: `💫 STUN ${c.species.snapStunDur}s`,
                color: '#d97706',
                life: 0.9
              });
            }
            if (c.species.deathRoll && !target.grabbedById) {
              const drSpec = c.species.deathRoll;
              c.deathRollTargetId = target.id;
              c.deathRollTimer = drSpec.duration ?? 1.5;
              c.deathRollTickTimer = (drSpec.duration ?? 1.5) / (drSpec.ticks ?? 3);
              target.grabbedById = c.id;
            }
          }
        }
        return;
      }

      if (equipOn && c.atkCd <= 0 && bestDist <= engageRange(target)) {
        tryAttack(state, addLog, c, target);
      }
      c.statusTag = `🐊 CD (${c.skillCd.toFixed(0)}s)`;
      return;
    }

    c.statusTag = c.skillCd > 0 ? `🐊 CD (${c.skillCd.toFixed(0)}s)` : '💤 Ambush';
    return;
  }

  // --- 3. DEER: Alert Sprinter & Charge (360° vision; 17s sight flee; post-hit charge) ---
  if (instinct === 'deer') {
    const visionRange = c.species.visionRange ?? 135;

    // Active post-hit or Moose retaliate charge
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
        c.vx *= 0.35;
        c.vy *= 0.35;
      }
      return;
    }

    // Start queued post-hit charge as soon as Deer is free (e.g., freed from Mantis)
    if (c.deerHitWindowTimer > 0 && c.deerChargeCd <= 0 && c.species.hitChargeMode !== 'retaliate_nearest') {
      c.deerChargeAng = Math.atan2(c.y - c.deerHitOriginY, c.x - c.deerHitOriginX);
      c.deerChargeTimer = c.species.hitChargeDuration ?? 5.0;
      c.deerHitWindowTimer = 0;
      c.deerRetaliating = false;
      c.angle = c.deerChargeAng;
      spawnEffect(state, 'text', c.x, c.y - c.radius - 14, { text: '🦌 CHARGE!', color: '#b45309', life: 0.7 });
      return;
    }

    // Ongoing short-distance sight escape
    if (c.sightEscapeTimer > 0) {
      c.statusTag = '💨 Flee';
      steerTowardAngle(c, c.sightEscapeAng, speed * (c.species.sightEscapeSpeedMult ?? 1.45), dt, turnMult);
      return;
    }

    // Sight escape trigger (360° circular vision, 17s CD)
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

  // --- 4. HEDGEHOG: Quill Fortress (peaceful, never chases) ---
  if (instinct === 'hedgehog') {
    c.statusTag = c.curledTimer > 0 ? '🦔 Curled' : '🦔 Calm';
    if (tap) steerTowardAngle(c, Math.atan2(tap.y - c.y, tap.x - c.x), speed * 0.55, dt, turnMult);
    else driftPeacefully(c, speed * 0.45, dt, turnMult);
    return;
  }

  // --- 5. PUFFERFISH: Ricochet Toxin Bounce (360° vision; drifts until hit) ---
  if (instinct === 'pufferfish') {
    c.statusTag = c.puffCd > 0 ? `🐡 CD (${c.puffCd.toFixed(0)}s)` : '🐡 Calm';
    if (tap) steerTowardAngle(c, Math.atan2(tap.y - c.y, tap.x - c.x), speed * 0.55, dt, turnMult);
    else driftPeacefully(c, speed * 0.5, dt, turnMult);
    return;
  }

  // --- 6. BEE: Busy Pollinator & Grudge (peaceful until attacked) ---
  if (instinct === 'bee') {
    if (grudgeTarget) {
      c.statusTag = '💢 Grudge';
      pursueAndStrike(state, addLog, c, grudgeTarget, speed * 1.12, dt, turnMult);
    } else if (tap) {
      c.statusTag = '🫧 Curious';
      steerTowardAngle(c, Math.atan2(tap.y - c.y, tap.x - c.x), speed * 0.7, dt, turnMult);
    } else {
      c.statusTag = '🐝 Patrol';
      c.wanderTimer -= dt;
      if (c.wanderTimer <= 0) { c.wanderAngle = Math.random() * Math.PI * 2; c.wanderTimer = 1.0 + Math.random() * 1.2; }
      const zigAng = c.wanderAngle + Math.sin(state.elapsed * 5 + c.slitherPhase) * 0.55;
      steerTowardAngle(c, zigAng, speed * 0.65, dt, turnMult);
    }
    return;
  }

  // --- 7. DOG: Pack Instinct (social / breed roles) ---
  if (instinct === 'dog') {
    const role = c.species.packRole || 'pursuit';
    let target = null;

    if (role === 'guard') {
      const woundedAlly = state.creatures.find(o => o.id !== c.id && o.team === c.team && o.hp > 0 && o.hp < o.maxHp * 0.85);
      if (woundedAlly) target = findNearestEnemy(state, woundedAlly, 220, false);
      if (!target) target = findNearestEnemy(state, c, 115, false);
      if (target) {
        c.statusTag = '🛡️ Guard';
        pursueAndStrike(state, addLog, c, target, speed, dt, turnMult);
        return;
      }
    } else if (role === 'agile') {
      if (grudgeTarget && Math.hypot(grudgeTarget.x - c.x, grudgeTarget.y - c.y) < 130) {
        c.statusTag = '🐕 Snap';
        pursueAndStrike(state, addLog, c, grudgeTarget, speed, dt, turnMult);
        return;
      }
      c.statusTag = '🐕 Chill';
      if (tap) steerTowardAngle(c, Math.atan2(tap.y - c.y, tap.x - c.x), speed * 0.65, dt, turnMult);
      else driftPeacefully(c, speed * 0.55, dt, turnMult);
      return;
    } else if (role === 'herd') {
      const nearbyFoe = findNearestEnemy(state, c, 165, false);
      if (nearbyFoe) {
        c.statusTag = '🐕 Herd';
        const dist = Math.hypot(nearbyFoe.x - c.x, nearbyFoe.y - c.y);
        const orbitAng = Math.atan2(nearbyFoe.y - c.y, nearbyFoe.x - c.x) + (dist < 62 ? 1.25 : 0.45);
        steerTowardAngle(c, orbitAng, speed * 0.9, dt, turnMult);
        if (dist < c.radius + nearbyFoe.radius + 14) {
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
      if (!target && nearbyAllies.length > 0) {
        target = findNearestEnemy(state, nearbyAllies[0], 170, false);
      }
      if (target) {
        c.statusTag = c.packBoost ? '🐾 Pack Hunt' : '🐺 Hunt';
        pursueAndStrike(state, addLog, c, target, speed, dt, turnMult);
        return;
      }
    }

    c.statusTag = c.packBoost ? '🐾 Pack' : '🐕 Calm';
    if (nearbyAllies.length > 0 && Math.hypot(nearbyAllies[0].x - c.x, nearbyAllies[0].y - c.y) > 95) {
      steerTowardAngle(c, Math.atan2(nearbyAllies[0].y - c.y, nearbyAllies[0].x - c.x), speed * 0.65, dt, turnMult);
    } else if (tap) {
      steerTowardAngle(c, Math.atan2(tap.y - c.y, tap.x - c.x), speed * 0.65, dt, turnMult);
    } else {
      driftPeacefully(c, speed * 0.5, dt, turnMult);
    }
    return;
  }

  // --- 8. SNAKE: Coiled Warning (territorial personal-space strike + backoff) ---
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
      const slitherAng = (tap ? Math.atan2(tap.y - c.y, tap.x - c.x) : c.wanderAngle) + Math.sin(state.elapsed * 6 + c.slitherPhase) * 0.5;
      steerTowardAngle(c, slitherAng, speed * 0.55, dt, turnMult);
    }
    return;
  }

  // --- 9. SHARK: Cruiser & Blood Frenzy (cruises calmly until any enemy < 80% HP) ---
  if (instinct === 'shark') {
    speed *= 1.10;
    const wounded = state.creatures
      .filter(o => o.team !== c.team && o.hp > 0 && o.hp < o.maxHp * 0.80 && (!o.stealthed || c.species.electroSense || Math.hypot(o.x - c.x, o.y - c.y) < 75))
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
    if (bump && Math.hypot(bump.x - c.x, bump.y - c.y) <= engageRange(bump)) {
      tryAttack(state, addLog, c, bump);
    }
    if (tap) steerTowardAngle(c, Math.atan2(tap.y - c.y, tap.x - c.x), speed * 0.75, dt, turnMult);
    else driftPeacefully(c, speed * 0.75, dt, turnMult);
    return;
  }

  // --- 10. OX: Calm Grazer & Stampede (grazes calmly unless provoked or foe lingers ahead) ---
  if (instinct === 'ox') {
    let target = (c.provokedTimer > 0 && grudgeTarget) ? grudgeTarget : null;
    if (!target) {
      const ahead = findNearestEnemy(state, c, 210, false);
      if (ahead) {
        const angTo = Math.atan2(ahead.y - c.y, ahead.x - c.x);
        if (Math.abs(angleDiff(angTo, c.angle)) < 0.85) target = ahead;
      }
    }

    if (target) {
      const desiredAng = Math.atan2(target.y - c.y, target.x - c.x);
      if (Math.abs(angleDiff(desiredAng, c.angle)) < 0.65 && state.phase !== 'DRY_FINALE') {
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
    if (tap) steerTowardAngle(c, Math.atan2(tap.y - c.y, tap.x - c.x), speed * 0.5, dt, turnMult);
    else driftPeacefully(c, speed * 0.42, dt, turnMult);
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

  const equipOn = !!state.equipCardsEnabled;
  const useRanged = equipOn && c.attack.type === 'ranged';
  const idealDist = useRanged ? c.attack.range * 0.72 : (c.radius + target.radius + 8);
  const strikeReach = (equipOn ? Math.max(c.attack.range, c.species.biteRange) : c.species.biteRange) + target.radius;

  if (dist > idealDist) steerTowardAngle(c, desiredAng, speed, dt, turnMult);
  else rotateToward(c, desiredAng, c.species.turnRate * turnMult * dt);

  if (dist <= strikeReach) {
    tryAttack(state, addLog, c, target);
  }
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
  const equipOn = !!state.equipCardsEnabled;
  const atk = c.attack;
  const instinct = getActiveInstinctId(c);

  const baseCd = equipOn ? atk.cd : (c.species.biteCd || 1.4);
  c.atkCd = (instinct === 'dog' && c.packBoost) ? baseCd * 0.85 : baseCd;
  c.swingAnim = 0.25;
  c.stealthed = false;

  if (equipOn && atk.type === 'ranged') {
    const ang = Math.atan2(target.y - c.y, target.x - c.x);
    state.projectiles.push({
      owner: c, team: c.team,
      x: c.x + Math.cos(ang) * (c.radius + 6),
      y: c.y + Math.sin(ang) * (c.radius + 6),
      vx: Math.cos(ang) * atk.projSpeed, vy: Math.sin(ang) * atk.projSpeed,
      r: atk.id === 'inkcannon' ? 7 : 5.5,
      dmg: atk.dmg, kb: atk.kb ?? 45, scramble: atk.scramble || 0, color: atk.color, life: 2.2
    });
    return;
  }

  const dist = Math.hypot(target.x - c.x, target.y - c.y);
  const reach = (equipOn ? Math.max(atk.range, c.species.biteRange) : c.species.biteRange) + target.radius;
  const slashCol = equipOn ? atk.color : c.color;
  spawnEffect(state, 'slash', c.x, c.y, { color: slashCol, radius: reach * 0.65, angle: c.angle, life: 0.22 });

  if (dist <= reach) {
    const dmg = equipOn ? Math.max(atk.dmg, Math.round(c.species.biteDmg * 0.5)) : c.species.biteDmg;
    const kb = equipOn ? (atk.kb ?? 45) : (c.species.grabPull ? -35 : 48);
    resolveHit(state, addLog, c, target, {
      dmg,
      isProjectile: false,
      kb,
      pierceDr: equipOn ? (atk.pierceDr || 0) : 0,
      burn: equipOn ? (atk.burn || 0) : 0,
      bonusStill: equipOn ? (atk.bonusStill || 0) : 0
    });
  } else if (c.species.id === 'saltwater_croc') {
    c.recoveryTimer = 1.2;
  }
}
