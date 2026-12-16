import { constrainToBowl, getBowlHalfWidthAtY, getWaterSurfaceY } from './fish_bowl.js';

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

export function resolveHit(state, addLog, attacker, target, hitInfo) {
  if (!target || target.hp <= 0) return;

  const targetInstinct = getActiveInstinctId(target);
  const attackerInstinct = attacker ? getActiveInstinctId(attacker) : null;

  // Step 1: Rubber Shield
  if (hitInfo.isProjectile && target.defense.id === 'rubber' && Math.random() < 0.25) {
    spawnEffect(state, 'ring', target.x, target.y, { color: '#facc15', radius: target.radius + 16, life: 0.4 });
    spawnEffect(state, 'text', target.x, target.y - target.radius - 10, { text: 'REFLECT!', color: '#ca8a04', life: 0.8 });
    addLog(`🟡 ${target.species.name}'s Rubber Shield reflected a projectile!`, 'text-amber-600');
    if (hitInfo.projRef) {
      hitInfo.projRef.owner = target;
      hitInfo.projRef.team = target.team;
      hitInfo.projRef.vx = -hitInfo.projRef.vx * 1.1;
      hitInfo.projRef.vy = -hitInfo.projRef.vy * 1.1;
    }
    return;
  }

  // Step 2: Forward / Backward Warp Shield
  if (!hitInfo.isProjectile && attacker && (target.defense.id === 'fwd_warp' || target.defense.id === 'bwd_warp') && Math.random() < 0.10) {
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
    return;
  }

  // Step 3: Ice Shield
  if (target.defense.id === 'ice' && Math.random() < 0.05 && attacker) {
    attacker.frozenTimer = Math.max(attacker.frozenTimer, 0.5);
    attacker.statusTag = '🧊 Frozen';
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
  let kbVal = hitInfo.kb || 0;

  // Shark Blood Frenzy bonus damage
  if (attacker && attackerInstinct === 'shark' && attacker.frenzyActive) {
    dmg *= 1 + (attacker.species.frenzyBonus || 0.25);
  }

  // Ox Stampede Gore Impact
  if (attacker && attackerInstinct === 'ox' && !hitInfo.isProjectile && attacker.chargeMeter >= 0.85) {
    const goreDmg = attacker.species.chargeDmg || 28;
    const goreKb = attacker.species.chargeKb || 165;
    dmg += goreDmg;
    kbVal += goreKb;
    attacker.chargeMeter = 0;
    spawnEffect(state, 'ring', target.x, target.y, { color: '#f59e0b', radius: target.radius + 20, life: 0.45 });
    spawnEffect(state, 'text', target.x, target.y - target.radius - 18, { text: '💥 GORE!', color: '#d97706', life: 0.8 });
    addLog(`🐂 ${attacker.species.name} landed a Stampede Gore on ${target.species.name}!`, 'text-amber-700');
  }

  let dr = target.species.dr || 0;
  if (targetInstinct === 'crocodile' && !target.species.dr) dr += 0.18;
  if (target.curledTimer > 0) dr += 0.30;

  // Ox frontal DR while charging
  if (targetInstinct === 'ox' && target.chargeMeter >= 0.85 && attacker) {
    const toAtk = Math.atan2(attacker.y - target.y, attacker.x - target.x);
    const diff = Math.abs(Math.atan2(Math.sin(toAtk - target.angle), Math.cos(toAtk - target.angle)));
    if (diff < Math.PI * 0.5) dr += 0.25;
  }

  if (hitInfo.pierceDr) dr = Math.max(0, dr * (1 - hitInfo.pierceDr));

  const targetSpeed = Math.hypot(target.vx, target.vy);
  if (hitInfo.bonusStill && (targetSpeed < 16 || target.curledTimer > 0)) dmg *= hitInfo.bonusStill;

  if (target.species.preCurl && target.curledTimer <= 0 && attacker) {
    const toAtk = Math.atan2(attacker.y - target.y, attacker.x - target.x);
    const diff = Math.abs(Math.atan2(Math.sin(toAtk - target.angle), Math.cos(toAtk - target.angle)));
    if (diff > Math.PI * 0.65) dmg *= 1.20;
  }

  dmg = Math.max(4, Math.round(dmg * (1 - Math.min(0.75, dr))));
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
    const vDps = attacker.species.venomDps || 10;
    const sDur = attacker.species.constrict ? 2.5 : 1.5;
    target.venomTimer = Math.max(target.venomTimer, vDur);
    target.venomDps = Math.max(target.venomDps || 0, vDps);
    target.slowTimer = Math.max(target.slowTimer, sDur);
    spawnEffect(state, 'text', target.x, target.y - target.radius - 16, { text: '☠️ VENOM', color: '#16a34a', life: 0.7 });
  }

  if (attacker && kbVal) {
    if (target.species.fuzzyFirst && !target.fuzzyUsed) {
      target.fuzzyUsed = true;
    } else {
      const ang = Math.atan2(target.y - attacker.y, target.x - attacker.x);
      const kbMult = target.species.kbMult || 1.0;
      target.vx += Math.cos(ang) * kbVal * kbMult;
      target.vy += Math.sin(ang) * kbVal * kbMult;
    }
  }

  // Dog pack sub-roles
  if (attacker && attackerInstinct === 'dog' && attacker.species.packRole === 'herd') {
    const herdAng = Math.atan2(state.bowl.cy - target.y, state.bowl.cx - target.x);
    target.vx += Math.cos(herdAng) * 55;
    target.vy += Math.sin(herdAng) * 55;
  }
  if (targetInstinct === 'dog' && target.species.packRole === 'agile' && target.evadeCd <= 0 && target.hp > 0) {
    target.evadeCd = 4.0;
    const sideAng = target.angle + (Math.random() < 0.5 ? Math.PI / 2 : -Math.PI / 2);
    target.vx += Math.cos(sideAng) * 140;
    target.vy += Math.sin(sideAng) * 140;
    spawnEffect(state, 'text', target.x, target.y - target.radius - 14, { text: '💨 EVADE', color: '#ea580c', life: 0.65 });
  }

  // Bee Grudge
  if (targetInstinct === 'bee' && attacker) target.grudgeId = attacker.id;

  // Hedgehog Quill Fortress
  if (targetInstinct === 'hedgehog') {
    if (target.curledTimer <= 0) target.curledTimer = target.species.fastUncurl ? 1.8 : 3.2;
    const qDmg = target.species.quillDmg || 28;
    const qKb = target.species.quillKb || 95;
    if (!hitInfo.isProjectile && attacker && attacker.hp > 0) {
      attacker.hp -= qDmg;
      attacker.hitFlash = 0.14;
      const pushAng = Math.atan2(attacker.y - target.y, attacker.x - target.x);
      attacker.vx += Math.cos(pushAng) * qKb;
      attacker.vy += Math.sin(pushAng) * qKb;
      spawnEffect(state, 'text', attacker.x, attacker.y - attacker.radius, { text: `-${qDmg} 🦔`, color: '#78716c', life: 0.6 });
      if (attacker.hp <= 0) handleKO(state, addLog, attacker, target);
    }
  }

  // Pufferfish Inflate & Repel
  if (targetInstinct === 'pufferfish' && target.puffCd <= 0 && target.puffedTimer <= 0) {
    target.puffedTimer = target.species.puffDur || 4.5;
    target.puffCd = 7.5;
    spawnEffect(state, 'ring', target.x, target.y, { color: '#eab308', radius: target.radius * 2.1, life: 0.45 });
    for (const other of state.creatures) {
      if (other.id !== target.id && other.team !== target.team && other.hp > 0) {
        const d = Math.hypot(other.x - target.x, other.y - target.y);
        if (d < target.radius * 2.8) {
          const a = Math.atan2(other.y - target.y, other.x - target.x);
          other.vx += Math.cos(a) * 140;
          other.vy += Math.sin(a) * 140;
        }
      }
    }
    const reflectRate = target.species.puffReflect || 0.35;
    if (!hitInfo.isProjectile && attacker && attacker.hp > 0) {
      const refDmg = Math.round(dmg * reflectRate);
      attacker.hp -= refDmg;
      spawnEffect(state, 'text', attacker.x, attacker.y - attacker.radius, { text: `-${refDmg} 🎈`, color: '#ca8a04', life: 0.6 });
      if (attacker.hp <= 0) handleKO(state, addLog, attacker, target);
    }
    if (target.species.puffWave) {
      for (const p of state.projectiles) {
        if (p.team !== target.team && Math.hypot(p.x - target.x, p.y - target.y) < 95) {
          p.vx = -p.vx;
          p.vy = -p.vy;
        }
      }
    }
  }

  if (target.hp <= 0) handleKO(state, addLog, target, attacker);
}

export function handleKO(state, addLog, victim, killer) {
  spawnEffect(state, 'ring', victim.x, victim.y, { color: '#f43f5e', radius: victim.radius * 1.8, life: 0.5 });

  if (getActiveInstinctId(victim) === 'bee' && killer && killer.hp > 0) {
    const stingDmg = 95;
    killer.hp -= stingDmg;
    killer.hitFlash = 0.2;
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
    if (c.hitFlash > 0) c.hitFlash -= stepDt;
    if (c.swingAnim > 0) c.swingAnim -= stepDt;
    if (c.atkCd > 0) c.atkCd -= stepDt;
    if (c.puffCd > 0) c.puffCd -= stepDt;
    if (c.curledTimer > 0) c.curledTimer -= stepDt;
    if (c.puffedTimer > 0) c.puffedTimer -= stepDt;
    if (c.frozenTimer > 0) c.frozenTimer -= stepDt;
    if (c.scrambleTimer > 0) c.scrambleTimer -= stepDt;
    if (c.recoveryTimer > 0) c.recoveryTimer -= stepDt;
    if (c.hopCd > 0) c.hopCd -= stepDt;
    if (c.slowTimer > 0) c.slowTimer -= stepDt;
    if (c.evadeCd > 0) c.evadeCd -= stepDt;

    if (c.burnTimer > 0) {
      c.burnTimer -= stepDt;
      c.hp -= 12 * stepDt;
      if (c.hp <= 0) { handleKO(state, addLog, c, null); continue; }
    }

    if (c.venomTimer > 0) {
      c.venomTimer -= stepDt;
      c.hp -= (c.venomDps || 10) * stepDt;
      if (c.hp <= 0) { handleKO(state, addLog, c, null); continue; }
    }

    c.radius = c.puffedTimer > 0 ? c.baseRadius * 1.48 : c.baseRadius;

    if (state.phase === 'DRAINING') {
      const dxD = cx - c.x, dyD = (bottomY - c.radius) - c.y;
      const distD = Math.hypot(dxD, dyD) || 1;
      const pull = 10 + drainProgress * 36;
      c.vx += (dxD / distD) * pull * stepDt;
      c.vy += (dyD / distD) * pull * stepDt;
    } else {
      c.vy += 220 * stepDt;
      c.vx += (cx - c.x) * 0.45 * stepDt;
    }

    if (c.frozenTimer > 0) { c.statusTag = '🧊 Frozen'; c.vx *= 0.85; c.vy *= 0.85; }
    else if (c.curledTimer > 0) { c.statusTag = '🦔 Curled'; c.vx *= 0.88; c.vy *= 0.88; }
    else if (c.recoveryTimer > 0) { c.statusTag = '😮‍💨 Pause'; c.vx *= 0.90; c.vy *= 0.90; }
    else { runCreatureAI(state, addLog, c, stepDt, drainProgress); }

    c.x += c.vx * stepDt;
    c.y += c.vy * stepDt;
    const drag = state.phase === 'DRY_FINALE' ? 0.82 : 0.93;
    c.vx *= Math.pow(drag, stepDt * 60);
    c.vy *= Math.pow(drag, stepDt * 60);

    if (c.species.camo) {
      if (Math.hypot(c.vx, c.vy) < 18) {
        c.idleTime += stepDt;
        if (c.idleTime >= 10) c.stealthed = true;
      } else { c.idleTime = 0; c.stealthed = false; }
      if (c.stealthed) c.statusTag = '🌿 Camo';
    }
    constrainToBowl(state, c);
  }

  // Soft circle separation & Ox Stampede collision Gore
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
        a.x -= nx * overlap; a.y -= ny * overlap;
        b.x += nx * overlap; b.y += ny * overlap;
        if (a.species.antlerPush && b.radius < a.radius) { b.vx += nx * 45; b.vy += ny * 45; }
        if (b.species.antlerPush && a.radius < b.radius) { a.vx -= nx * 45; a.vy -= ny * 45; }

        if (a.team !== b.team) {
          if (getActiveInstinctId(a) === 'ox' && a.chargeMeter >= 0.85) {
            resolveHit(state, addLog, a, b, { dmg: a.species.biteDmg || 38, isProjectile: false, kb: 40 });
          }
          if (b.hp > 0 && getActiveInstinctId(b) === 'ox' && b.chargeMeter >= 0.85) {
            resolveHit(state, addLog, b, a, { dmg: b.species.biteDmg || 38, isProjectile: false, kb: 40 });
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
  let speed = c.species.speed;
  let turnMult = 1.0;

  if (c.defense.id === 'nil') speed *= 1.10;
  if (c.puffedTimer > 0) speed *= 0.40;
  if (c.slowTimer > 0) speed *= 0.60;
  else if (c.venomTimer > 0) speed *= 0.75;
  if (state.phase === 'DRY_FINALE') speed *= 0.20;

  // Bee Swarm Bond
  if (instinct === 'bee' || c.species.swarmBond) {
    const hasAlly = state.creatures.some(o => o.id !== c.id && o.team === c.team && Math.hypot(o.x - c.x, o.y - c.y) < 120);
    if (hasAlly) speed *= 1.20;
  }

  // Dog Pack Instinct
  c.packBoost = false;
  if (instinct === 'dog') {
    const nearbyAllies = state.creatures.filter(o => o.id !== c.id && o.team === c.team && o.hp > 0 && Math.hypot(o.x - c.x, o.y - c.y) < 170);
    if (nearbyAllies.length >= 1) {
      speed *= 1.18;
      c.packBoost = true;
    }
  }

  // Hedgehog automatic curl below 60% HP if not curled recently
  if (instinct === 'hedgehog' && c.hp < c.maxHp * 0.6 && !c.lowHpCurlUsed && c.curledTimer <= 0) {
    c.lowHpCurlUsed = true;
    c.curledTimer = 2.4;
    return;
  }

  let target = c.grudgeId ? (state.creatures.find(o => o.id === c.grudgeId && o.hp > 0) || null) : null;
  if (!target) c.grudgeId = null;

  // Dog Guard targeting: protect wounded ally
  if (!target && instinct === 'dog' && c.species.packRole === 'guard') {
    const woundedAlly = state.creatures.find(o => o.id !== c.id && o.team === c.team && o.hp > 0 && o.hp < o.maxHp * 0.65);
    if (woundedAlly) {
      target = findNearestEnemy(state, woundedAlly, 240, !!c.species.electroSense);
    }
  }

  // Shark Blood Frenzy: lock onto wounded enemies (<65% HP)
  c.frenzyActive = false;
  if (instinct === 'shark') {
    speed *= 1.10; // Continuous cruise momentum
    const woundedEnemies = state.creatures
      .filter(o => o.team !== c.team && o.hp > 0 && o.hp < o.maxHp * 0.65 && (!o.stealthed || c.species.electroSense || Math.hypot(o.x - c.x, o.y - c.y) < 75))
      .sort((a, b) => a.hp - b.hp);
    if (woundedEnemies.length > 0) {
      target = woundedEnemies[0];
      c.frenzyActive = true;
      speed *= 1.35;
    }
  }

  if (!target) target = findNearestEnemy(state, c, 480, !!c.species.electroSense);

  const tap = state.tapSpots[state.tapSpots.length - 1];
  const isMantisCalm = instinct === 'mantis' && drainProgress < 0.5 && state.phase === 'DRAINING';

  // Crocodile Death-Roll Ambush
  if (instinct === 'crocodile' && !c.species.patrol) {
    c.statusTag = '💤 Ambush';
    if (target) {
      const dist = Math.hypot(target.x - c.x, target.y - c.y);
      const angTo = Math.atan2(target.y - c.y, target.x - c.x);
      rotateToward(c, angTo, c.species.turnRate * dt);
      const cone = c.species.wideArc ? 0.85 : 0.42;
      const diff = Math.abs(Math.atan2(Math.sin(angTo - c.angle), Math.cos(angTo - c.angle)));
      if (dist < Math.max(c.species.biteRange, c.attack.range) + target.radius + 14 && diff < cone) {
        c.statusTag = '🐊 SNAP!';
        const lungeForce = c.species.lunge || 115;
        c.vx += Math.cos(c.angle) * lungeForce;
        c.vy += Math.sin(c.angle) * lungeForce;
        tryAttack(state, addLog, c, target);
      }
    }
    return;
  }

  // Mantis Calm Phase
  if (isMantisCalm) {
    c.statusTag = c.stealthed ? '🌿 Camo' : '😌 Calm';
    if (tap && !c.species.camo) steerTowardAngle(c, Math.atan2(tap.y - c.y, tap.x - c.x), speed * 0.45, dt, turnMult);
    return;
  }

  // Deer Skittish Sprinter
  if (instinct === 'deer') {
    const danger = findNearestEnemy(state, c, 145, false);
    if (danger && (c.hp < c.maxHp * 0.5 || Math.hypot(danger.x - c.x, danger.y - c.y) < 115)) {
      c.statusTag = '💨 Flee';
      const fleeAng = Math.atan2(c.y - danger.y, c.x - danger.x);
      if (c.species.hop && c.hopCd <= 0) {
        c.hopCd = 2.6;
        const sideAng = fleeAng + (Math.random() < 0.5 ? 1.1 : -1.1);
        c.vx += Math.cos(sideAng) * 145;
        c.vy += Math.sin(sideAng) * 145;
      } else {
        steerTowardAngle(c, fleeAng, speed * 1.55, dt, turnMult);
      }
      if (Math.hypot(danger.x - c.x, danger.y - c.y) < Math.max(c.attack.range, c.species.biteRange) + danger.radius) {
        tryAttack(state, addLog, c, danger);
      }
      return;
    }
  }

  if (target) {
    const dist = Math.hypot(target.x - c.x, target.y - c.y);
    let desiredAng = Math.atan2(target.y - c.y, target.x - c.x);

    // Ox Stampede Charge buildup
    if (instinct === 'ox') {
      const diff = Math.abs(Math.atan2(Math.sin(desiredAng - c.angle), Math.cos(desiredAng - c.angle)));
      if (diff < 0.55 && state.phase !== 'DRY_FINALE') {
        c.chargeMeter = Math.min(1, c.chargeMeter + dt / 2.2);
      } else {
        c.chargeMeter = Math.max(0, c.chargeMeter - dt * 0.8);
      }
      if (c.chargeMeter >= 0.85) {
        speed *= 1.45;
        turnMult = 0.55;
      }
    } else {
      c.chargeMeter = 0;
    }

    // Snake S-wave slither
    if (instinct === 'snake') {
      desiredAng += Math.sin(state.elapsed * 7 + c.slitherPhase) * 0.45;
    }

    if (c.scrambleTimer > 0) desiredAng += Math.sin(state.elapsed * 12) * 1.6;

    // Status Tag priority
    if (c.puffedTimer > 0) c.statusTag = '🎈 Puffed';
    else if (c.venomTimer > 0) c.statusTag = '☠️ Venom';
    else if (c.grudgeId) c.statusTag = '💢 Grudge';
    else if (instinct === 'shark' && c.frenzyActive) c.statusTag = '🦈 Frenzy';
    else if (instinct === 'ox' && c.chargeMeter >= 0.85) c.statusTag = '🐂 Charge!';
    else if (instinct === 'dog' && c.packBoost) c.statusTag = '🐾 Pack';
    else if (instinct === 'snake') c.statusTag = '🐍 Slither';
    else if (instinct === 'mantis') c.statusTag = '🍽️ Hungry';
    else c.statusTag = '';

    const idealDist = c.attack.type === 'ranged' ? c.attack.range * 0.72 : (c.radius + target.radius + 8);
    if (dist > idealDist) steerTowardAngle(c, desiredAng, speed, dt, turnMult);
    else rotateToward(c, desiredAng, c.species.turnRate * turnMult * dt);

    if (dist <= Math.max(c.attack.range, c.species.biteRange) + target.radius) {
      tryAttack(state, addLog, c, target);
    }
  } else if (tap) {
    c.statusTag = '🫧 Curious';
    steerTowardAngle(c, Math.atan2(tap.y - c.y, tap.x - c.x), speed * 0.7, dt, turnMult);
  } else {
    c.wanderTimer -= dt;
    if (c.wanderTimer <= 0) {
      c.wanderAngle = Math.random() * Math.PI * 2;
      c.wanderTimer = 1.5 + Math.random() * 2;
    }
    steerTowardAngle(c, c.wanderAngle, speed * 0.55, dt, turnMult);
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
  const diff = Math.atan2(Math.sin(targetAng - c.angle), Math.cos(targetAng - c.angle));
  c.angle = Math.abs(diff) <= maxStep ? targetAng : c.angle + Math.sign(diff) * maxStep;
}

function steerTowardAngle(c, targetAng, speed, dt, turnMult = 1.0) {
  rotateToward(c, targetAng, c.species.turnRate * turnMult * dt);
  c.vx += Math.cos(c.angle) * speed * 3.2 * dt;
  c.vy += Math.sin(c.angle) * speed * 3.2 * dt;
}

function tryAttack(state, addLog, c, target) {
  if (c.atkCd > 0) return;
  const atk = c.attack;
  const instinct = getActiveInstinctId(c);
  c.atkCd = (instinct === 'dog' && c.packBoost) ? atk.cd * 0.85 : atk.cd;
  c.swingAnim = 0.25;
  c.stealthed = false;

  if (atk.type === 'ranged') {
    const ang = Math.atan2(target.y - c.y, target.x - c.x);
    state.projectiles.push({
      owner: c, team: c.team,
      x: c.x + Math.cos(ang) * (c.radius + 6),
      y: c.y + Math.sin(ang) * (c.radius + 6),
      vx: Math.cos(ang) * atk.projSpeed, vy: Math.sin(ang) * atk.projSpeed,
      r: atk.id === 'inkcannon' ? 7 : 5.5,
      dmg: atk.dmg, kb: atk.kb, scramble: atk.scramble || 0, color: atk.color, life: 2.2
    });
  } else {
    const dist = Math.hypot(target.x - c.x, target.y - c.y);
    const reach = Math.max(atk.range, c.species.biteRange) + target.radius;
    spawnEffect(state, 'slash', c.x, c.y, { color: atk.color, radius: reach * 0.65, angle: c.angle, life: 0.22 });
    if (dist <= reach) {
      resolveHit(state, addLog, c, target, {
        dmg: Math.max(atk.dmg, c.species.biteDmg), isProjectile: false, kb: atk.kb || 0,
        pierceDr: atk.pierceDr || 0, burn: atk.burn || 0, bonusStill: atk.bonusStill || 0
      });
    } else if (c.species.id === 'saltwater_croc') {
      c.recoveryTimer = 1.5;
    }
  }
}
