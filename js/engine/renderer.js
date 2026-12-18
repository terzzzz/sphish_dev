// File: js/engine/renderer.js
// Summary: Cartoon top-down warrior renderer (ignoring .jpeg sprites for now) with
//          ground shadows, facing chevrons, animated animal limbs, anime facial reactions,
//          hit-jitter, squash-and-stretch, and floating emotes.

export class SphishRenderer {
  constructor() {
    // Reserved for future humanoid sprite sheets
    this.cleanCache = new Map();
  }

  // Animated animal limbs / weapons drawn around the cartoon warrior body
  drawAnimalFeatures(ctx, c, instinctId, r, timeSec) {
    const facingLeft = Math.cos(c.angle) < 0;
    const swingPulse = c.swingAnim > 0 ? Math.sin(c.swingAnim * 24) : 0;

    ctx.save();
    ctx.rotate(c.angle);
    if (facingLeft) ctx.scale(1, -1); // Keep dorsal features upright when facing left

    if (instinctId === 'mantis') {
      const holding = !!c.grappleTargetId;
      const reach = holding
        ? (r * 0.42 + Math.abs(swingPulse) * 7)
        : (r * 0.18 + Math.abs(swingPulse) * 8 + Math.sin(timeSec * 6 + c.id) * 2);
      const spread = holding ? (0.26 - Math.abs(swingPulse) * 0.16) : 0.46;

      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(r * 0.60, side * r * 0.44);
        ctx.rotate(side * spread);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 6.5;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(r * 0.46 + reach, side * r * 0.22);
        ctx.lineTo(r * 0.78 + reach, -side * r * 0.12);
        ctx.stroke();

        ctx.strokeStyle = c.color || '#65a30d';
        ctx.lineWidth = 3.4;
        ctx.stroke();

        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(r * 0.78 + reach, -side * r * 0.12, 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (instinctId === 'crocodile') {
      const jawOpen = c.swingAnim > 0 ? 0.05 : (c.skillCd <= 0 ? 0.42 : 0.16);
      const jawLen = r * 0.85;

      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(r * 0.52, side * r * 0.12);
        ctx.rotate(side * jawOpen);
        ctx.fillStyle = c.color || '#3f6212';
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(0, side < 0 ? -7.5 : 0, jawLen, 7.5, 3);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        for (let t = 4; t < jawLen - 4; t += 6) {
          ctx.beginPath();
          ctx.moveTo(t, 0);
          ctx.lineTo(t + 2.5, -side * 4);
          ctx.lineTo(t + 5, 0);
          ctx.fill();
        }
        ctx.restore();
      }
    } else if (instinctId === 'deer') {
      const charging = c.deerChargeTimer > 0;
      ctx.strokeStyle = charging ? '#f59e0b' : '#78350f';
      ctx.lineWidth = charging ? 4.4 : 3.2;
      ctx.lineCap = 'round';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(r * 0.15, side * r * 0.62);
        ctx.lineTo(r * 0.58, side * r * 1.18);
        ctx.lineTo(r * 0.92, side * r * 1.02);
        ctx.moveTo(r * 0.46, side * r * 1.00);
        ctx.lineTo(r * 0.72, side * r * 1.32);
        ctx.stroke();
      }
    } else if (instinctId === 'hedgehog') {
      // Spikes on sides & back ONLY — front ±45° stays visibly smooth
      const safeHalf = c.species.frontSafeHalfAngle ?? (Math.PI / 4);
      const quillReady = c.quillCd <= 0;
      const justFired = c.quillCd > (c.species.quillCd ?? 6.0) - 0.5;
      const spikeCount = 11;
      const startA = safeHalf + 0.08;
      const endA = Math.PI * 2 - safeHalf - 0.08;

      ctx.fillStyle = justFired ? '#f97316' : (quillReady ? '#44403c' : '#94a3b8');
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.4;

      for (let i = 0; i < spikeCount; i++) {
        const a = startA + (i / (spikeCount - 1)) * (endA - startA);
        const len = justFired ? r + 13 : (quillReady ? r + 9.5 : r + 5.5);
        ctx.beginPath();
        ctx.moveTo(Math.cos(a - 0.13) * r * 0.86, Math.sin(a - 0.13) * r * 0.86);
        ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
        ctx.lineTo(Math.cos(a + 0.13) * r * 0.86, Math.sin(a + 0.13) * r * 0.86);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    } else if (instinctId === 'ox') {
      const charged = c.chargeMeter >= 0.85;
      ctx.strokeStyle = charged ? '#fef08a' : '#f8fafc';
      ctx.lineWidth = charged ? 5.5 : 4.5;
      ctx.lineCap = 'round';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(r * 0.30, side * r * 0.56);
        ctx.quadraticCurveTo(r * 0.92, side * r * 1.22, r * 1.22, side * r * 0.58);
        ctx.stroke();
      }
    } else if (instinctId === 'pufferfish') {
      const active = c.pufferBouncing || c.puffedTimer > 0;
      const spikes = active ? 12 : 6;
      ctx.fillStyle = active ? '#a855f7' : '#ca8a04';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.2;
      for (let i = 0; i < spikes; i++) {
        const a = (i / spikes) * Math.PI * 2 + timeSec * (active ? 4.0 : 0.4);
        const tip = active ? r + 8.5 : r + 4.5;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a - 0.14) * r * 0.88, Math.sin(a - 0.14) * r * 0.88);
        ctx.lineTo(Math.cos(a) * tip, Math.sin(a) * tip);
        ctx.lineTo(Math.cos(a + 0.14) * r * 0.88, Math.sin(a + 0.14) * r * 0.88);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    } else if (instinctId === 'bee') {
      const flap = Math.sin(timeSec * 36 + c.id) * 0.35;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.4;
      ctx.save();
      ctx.translate(-r * 0.12, -r * 0.78);
      ctx.rotate(-0.4 + flap);
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.25, r * 0.38, r * 0.21, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      const lowHp = !c.species.noLowHpSting && c.hp <= c.maxHp * (c.species.lowHpThreshold ?? 0.20);
      ctx.fillStyle = lowHp ? '#ef4444' : '#1e293b';
      ctx.beginPath();
      ctx.moveTo(-r * 0.85, -4.5);
      ctx.lineTo(-r - (lowHp ? 14 : 9), 0);
      ctx.lineTo(-r * 0.85, 4.5);
      ctx.closePath();
      ctx.fill();
    } else if (instinctId === 'dog') {
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.ellipse(-r * 0.10, -r * 0.88, r * 0.30, r * 0.17, -0.35, 0, Math.PI * 2);
      ctx.ellipse(-r * 0.10, r * 0.88, r * 0.30, r * 0.17, 0.35, 0, Math.PI * 2);
      ctx.fill();
    } else if (instinctId === 'snake') {
      const wag = Math.sin(timeSec * 10 + c.id) * 6;
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 7.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-r * 0.80, 0);
      ctx.quadraticCurveTo(-r * 1.18, wag, -r * 1.44, -wag * 0.5);
      ctx.stroke();
      ctx.strokeStyle = c.color || '#65a30d';
      ctx.lineWidth = 4.5;
      ctx.stroke();

      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(r * 0.88, 0); ctx.lineTo(r * 1.20, 0);
      ctx.lineTo(r * 1.34, -4);
      ctx.moveTo(r * 1.20, 0); ctx.lineTo(r * 1.34, 4);
      ctx.stroke();
    } else if (instinctId === 'shark') {
      ctx.fillStyle = c.color || '#475569';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-r * 0.20, -r * 0.72);
      ctx.lineTo(-r * 0.52, -r * 1.36);
      ctx.lineTo(r * 0.16, -r * 0.78);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  // Expressive anime face (pain > <, dizzy @ @, fierce attack grin, glossy eyes)
  drawAnimeFace(ctx, c, r, facingLeft, timeSec) {
    const faceDir = facingLeft ? -1 : 1;
    const fx = faceDir * r * 0.22;
    const fy = -r * 0.05;

    const isPain = !!(c.grabbedById || c.hitFlash > 0);
    const isStun = c.stunTimer > 0;
    const isFierce = !!(
      c.grappleTargetId ||
      c.deathRollTargetId ||
      c.swingAnim > 0 ||
      c.deerChargeTimer > 0 ||
      c.chargeMeter >= 0.85 ||
      c.frenzyActive ||
      c.pufferBouncing
    );

    ctx.save();
    ctx.translate(fx, fy);

    const eyeGap = r * 0.31;
    const eyeR = Math.max(3.6, r * 0.19);

    if (isPain) {
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-eyeGap - 4, -4); ctx.lineTo(-eyeGap + 2, 0); ctx.lineTo(-eyeGap - 4, 4);
      ctx.moveTo(eyeGap + 4, -4); ctx.lineTo(eyeGap - 2, 0); ctx.lineTo(eyeGap + 4, 4);
      ctx.stroke();

      ctx.fillStyle = '#e11d48';
      ctx.beginPath();
      ctx.ellipse(0, r * 0.28, r * 0.18, r * 0.12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Anime sweat drop
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(-faceDir * r * 0.56, -r * 0.42);
      ctx.quadraticCurveTo(-faceDir * r * 0.68, -r * 0.16, -faceDir * r * 0.56, -r * 0.14);
      ctx.quadraticCurveTo(-faceDir * r * 0.44, -r * 0.16, -faceDir * r * 0.56, -r * 0.42);
      ctx.fill();
    } else if (isStun) {
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(s * eyeGap, 0, eyeR * 0.85, timeSec * 8, timeSec * 8 + Math.PI * 1.6);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(0, r * 0.28, r * 0.10, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      const blinking = !isFierce && ((timeSec * 0.8 + c.id * 0.37) % 3.6) > 3.48;
      for (const s of [-1, 1]) {
        const ex = s * eyeGap;
        if (blinking) {
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(ex - eyeR * 0.8, 0);
          ctx.lineTo(ex + eyeR * 0.8, 0);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(ex, 0, eyeR, 0, Math.PI * 2);
          ctx.fillStyle = '#ffffff';
          ctx.fill();
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 1.6;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(ex + faceDir * eyeR * 0.25, 0, eyeR * 0.56, 0, Math.PI * 2);
          ctx.fillStyle = isFierce ? '#b91c1c' : '#0f172a';
          ctx.fill();

          ctx.beginPath();
          ctx.arc(ex + faceDir * eyeR * 0.1 - 1.2, -eyeR * 0.28, eyeR * 0.24, 0, Math.PI * 2);
          ctx.fillStyle = '#ffffff';
          ctx.fill();

          if (isFierce) {
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 2.5;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(ex - s * eyeR * 0.9, -eyeR * 1.15);
            ctx.lineTo(ex + s * eyeR * 0.9, -eyeR * 0.45);
            ctx.stroke();
          }
        }
      }

      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.9;
      ctx.lineCap = 'round';
      if (isFierce) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, r * 0.22, r * 0.21, 0.05 * Math.PI, 0.95 * Math.PI);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(0, r * 0.20, r * 0.13, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  drawSphish(ctx, c, opts = {}) {
    const { isSelected = false, setupSlot = null, instinctId = '', timeSec = 0 } = opts;
    const r = c.radius;
    const facingLeft = Math.cos(c.angle) < 0;
    const activeInstinct = instinctId || (c.species.animal || '').toLowerCase();

    // Subtle walk bounce + hurt jitter
    const speedMag = Math.hypot(c.vx || 0, c.vy || 0);
    const walkBob = speedMag > 12 ? Math.abs(Math.sin(timeSec * 12 + c.id)) * -3.2 : 0;
    const jitterX = (c.grabbedById || c.hitFlash > 0) ? (Math.random() - 0.5) * 4.5 : 0;
    const jitterY = (c.grabbedById || c.hitFlash > 0) ? (Math.random() - 0.5) * 4.5 : 0;

    ctx.save();
    ctx.translate(c.x + jitterX, c.y + jitterY);
    if (c.stealthed) ctx.globalAlpha = 0.35;

    // 1. Ground contact shadow (grounds the warrior on the turf)
    ctx.beginPath();
    ctx.ellipse(0, r * 0.78, r * 0.86, r * 0.34, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
    ctx.fill();

    // 2. Team base ring + facing chevron on turf
    const teamColor = c.team === 'A' ? '#2563eb' : '#e11d48';
    ctx.save();
    ctx.rotate(c.angle);
    ctx.beginPath();
    ctx.moveTo(r + 10, 0);
    ctx.lineTo(r + 3, -5);
    ctx.lineTo(r + 3, 5);
    ctx.closePath();
    ctx.fillStyle = teamColor;
    ctx.fill();
    ctx.restore();

    // Setup selection ring
    if (isSelected) {
      ctx.beginPath();
      ctx.arc(0, 0, r + 11, 0, Math.PI * 2);
      ctx.strokeStyle = teamColor;
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Japanese Honeybee cooldown aura ring
    if (c.species.teammateCdRate > 1.0 && setupSlot === null) {
      const auraR = c.species.auraRange ?? 135;
      ctx.beginPath();
      ctx.arc(0, 0, auraR, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(250, 204, 21, 0.08)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(234, 179, 8, 0.45)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([6, 6]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Status Auras (Frenzy, Venom, Poison, Charge)
    if (c.frenzyActive) {
      ctx.beginPath();
      ctx.arc(0, 0, r + 8, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(225, 29, 72, 0.80)';
      ctx.lineWidth = 2.6;
      ctx.stroke();
    }
    if (c.venomTimer > 0) {
      ctx.beginPath();
      ctx.arc(0, 0, r + 7, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(22, 163, 74, 0.85)';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([3, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (c.pctPoisonTimer > 0) {
      ctx.beginPath();
      ctx.arc(0, 0, r + 9, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(147, 51, 234, 0.85)';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([4, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (c.chargeMeter >= 0.85 || c.deerChargeTimer > 0) {
      ctx.beginPath();
      ctx.arc(0, 0, r + 8, c.angle - 0.85, c.angle + 0.85);
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.95)';
      ctx.lineWidth = 4;
      ctx.stroke();
    }

    // Squash & stretch on lunge/impact + walk bob
    let sx = 1, sy = 1;
    if (c.swingAnim > 0) {
      const k = Math.sin(c.swingAnim * 20) * 0.16;
      sx = 1 + k;
      sy = 1 - k * 0.7;
    } else if (c.hitFlash > 0) {
      sx = 0.86;
      sy = 1.15;
    }

    ctx.save();
    ctx.translate(0, walkBob);
    ctx.scale(sx, sy);

    // 3. Animated Animal Features / Limbs
    this.drawAnimalFeatures(ctx, c, activeInstinct, r, timeSec);

    // 4. Cel-Shaded Cartoon Fighter Body
    const bodyGrad = ctx.createRadialGradient(-r * 0.28, -r * 0.30, r * 0.12, 0, 0, r);
    if (c.hitFlash > 0) {
      bodyGrad.addColorStop(0, '#ffffff');
      bodyGrad.addColorStop(1, '#fecdd3');
    } else {
      bodyGrad.addColorStop(0, '#ffffff');
      bodyGrad.addColorStop(0.24, c.color || '#65a30d');
      bodyGrad.addColorStop(1, c.color || '#65a30d');
    }

    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    // Bee stripes inside body
    if (activeInstinct === 'bee') {
      ctx.save();
      ctx.clip();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.fillRect(-r * 0.52, -r, r * 0.22, r * 2);
      ctx.fillRect(-r * 0.04, -r, r * 0.20, r * 2);
      ctx.restore();
    }

    // Simple warrior belt / headband accent in team color
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = teamColor;
    ctx.fillRect(-r, r * 0.42, r * 2, r * 0.26);
    ctx.restore();

    // Crisp cartoon ink outline + outer team rim
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.lineWidth = 2.8;
    ctx.strokeStyle = '#1e293b';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, r + 2.2, 0, Math.PI * 2);
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = teamColor;
    ctx.stroke();

    // 5. Expressive Anime Face
    this.drawAnimeFace(ctx, c, r, facingLeft, timeSec);
    ctx.restore(); // end bob + squash/stretch

    // Stunned / Held rings
    if (c.stunTimer > 0) {
      ctx.beginPath();
      ctx.arc(0, 0, r + 4, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(251, 191, 36, 0.30)';
      ctx.fill();
    } else if (c.grabbedById) {
      ctx.beginPath();
      ctx.arc(0, 0, r + 4, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.90)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([4, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Floating Anime Emote
    if (c.emote && c.emoteTimer > 0) {
      ctx.save();
      ctx.font = 'bold 16px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(c.emote, r * 0.78, -r * 0.72 - Math.sin(timeSec * 12) * 2);
      ctx.restore();
    }

    // Overhead HP Bar & Status Tag
    ctx.globalAlpha = 1;
    const barW = 44;
    const barY = -r - 15;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.68)';
    ctx.fillRect(-barW / 2, barY, barW, 5.5);
    const pct = Math.max(0, c.hp / c.maxHp);
    ctx.fillStyle = pct > 0.5 ? '#22c55e' : (pct > 0.25 ? '#f59e0b' : '#ef4444');
    ctx.fillRect(-barW / 2, barY, barW * pct, 5.5);

    if (setupSlot !== null) {
      ctx.font = 'bold 11px Inter';
      ctx.fillStyle = isSelected ? teamColor : '#0f172a';
      ctx.textAlign = 'center';
      ctx.fillText(`#${setupSlot} • ${c.species.animal}`, 0, barY - 5);
    } else if (c.statusTag) {
      ctx.font = 'bold 10px Inter';
      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'center';
      ctx.fillText(c.statusTag, 0, barY - 4);
    }

    ctx.restore();
  }
}
