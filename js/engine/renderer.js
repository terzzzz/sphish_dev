// File: js/engine/renderer.js
// Summary: Renders Sphish sprites with 256x256 offscreen caching, color/contrast boost,
//          auto-cropped bounds, crisp rim outlines, and instinct status/aura visuals.

export class SphishRenderer {
  constructor() {
    this.rawImages = new Map();
    this.failedImages = new Set();
    this.cleanCache = new Map();
    this.flatCache = new Map();
  }

  loadImage(src) {
    if (!src || this.failedImages.has(src)) return null;
    if (this.rawImages.has(src)) return this.rawImages.get(src);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onerror = () => {
      this.failedImages.add(src);
    };
    img.src = src;
    this.rawImages.set(src, img);
    return img;
  }

  getFlatSprite(src) {
    if (!src || this.failedImages.has(src)) return null;
    if (this.flatCache.has(src)) return this.flatCache.get(src);

    const img = this.loadImage(src);
    if (!img || !img.complete || img.naturalWidth === 0) return null;

    const size = 96;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const sCtx = c.getContext('2d', { willReadFrequently: true });
    sCtx.imageSmoothingEnabled = true;
    sCtx.imageSmoothingQuality = 'high';
    sCtx.drawImage(img, 0, 0, size, size);
    const imgData = sCtx.getImageData(0, 0, size, size);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i] > 238 && d[i + 1] > 238 && d[i + 2] > 238) {
        d[i + 3] = 0;
      }
    }
    sCtx.putImageData(imgData, 0, 0);
    this.flatCache.set(src, c);
    return c;
  }

  // Removes white background with soft edge cleanup, auto-crops tight bounding box,
  // and applies a one-time saturation/contrast boost at 256x256 for crisp downscaling.
  getCleanSprite(src) {
    if (!src || this.failedImages.has(src)) return null;
    if (this.cleanCache.has(src)) return this.cleanCache.get(src);

    const img = this.loadImage(src);
    if (!img || !img.complete || img.naturalWidth === 0) return null;

    const size = 256;
    const tmp = document.createElement('canvas');
    tmp.width = size;
    tmp.height = size;
    const tCtx = tmp.getContext('2d', { willReadFrequently: true });
    tCtx.imageSmoothingEnabled = true;
    tCtx.imageSmoothingQuality = 'high';
    tCtx.drawImage(img, 0, 0, size, size);

    const imgData = tCtx.getImageData(0, 0, size, size);
    const d = imgData.data;

    let minX = size, minY = size, maxX = -1, maxY = -1;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const i = (y * size + x) * 4;
        const r = d[i], g = d[i + 1], b = d[i + 2];
        const minCh = Math.min(r, g, b);
        const maxCh = Math.max(r, g, b);
        const isNeutralWhite = (maxCh - minCh) < 16;

        if (minCh > 240) {
          d[i + 3] = 0;
        } else if (isNeutralWhite && minCh > 226) {
          // Softly feather near-white JPEG fringe pixels to reduce chalky halos
          const fade = (240 - minCh) / 14;
          d[i + 3] = Math.round(d[i + 3] * fade);
        }

        if (d[i + 3] > 28) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    tCtx.putImageData(imgData, 0, 0);

    const out = document.createElement('canvas');
    out.width = size;
    out.height = size;
    const oCtx = out.getContext('2d');
    oCtx.imageSmoothingEnabled = true;
    oCtx.imageSmoothingQuality = 'high';
    oCtx.filter = 'saturate(1.24) contrast(1.10) brightness(1.03)';

    if (maxX >= minX && maxY >= minY) {
      const bw = Math.max(1, maxX - minX + 1);
      const bh = Math.max(1, maxY - minY + 1);
      const targetSpan = size * 0.94;
      const scale = Math.min(targetSpan / bw, targetSpan / bh);
      const dw = bw * scale;
      const dh = bh * scale;
      const dx = (size - dw) * 0.5;
      const dy = (size - dh) * 0.5;
      oCtx.drawImage(tmp, minX, minY, bw, bh, dx, dy, dw, dh);
    } else {
      oCtx.drawImage(tmp, 0, 0, size, size);
    }
    oCtx.filter = 'none';

    this.cleanCache.set(src, out);
    return out;
  }

  // Detached Rayman-style floating hand holding weapon (only drawn when equipCardsEnabled)
  drawRaymanWeaponHand(ctx, c, r, facingLeft, timeSec) {
    const face = facingLeft ? -1 : 1;
    const bob = Math.sin(timeSec * 4.5 + c.id) * 2.2;
    const swingProgress = c.swingAnim > 0 ? Math.sin(c.swingAnim * 25) : 0;
    const handDist = r + 13 + Math.abs(swingProgress) * 5;
    const handX = face * handDist;
    const handY = r * 0.24 + bob;
    const handRot = swingProgress * 0.65 * face;
    const weaponSprite = c.attack.img ? this.getFlatSprite(c.attack.img) : null;

    ctx.save();
    ctx.translate(handX, handY);
    ctx.rotate(handRot);

    ctx.save();
    ctx.translate(face * 3, -1);
    if (weaponSprite) {
      if (facingLeft) ctx.scale(-1, 1);
      ctx.drawImage(weaponSprite, -2, -13, 24, 24);
    } else {
      ctx.fillStyle = c.attack.color || '#94a3b8';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.4;
      if (c.attack.type === 'ranged') {
        ctx.fillRect(face > 0 ? 0 : -15, -3.5, 15, 7);
        ctx.strokeRect(face > 0 ? 0 : -15, -3.5, 15, 7);
      } else {
        ctx.beginPath();
        ctx.moveTo(0, -3.5);
        ctx.lineTo(face * 19, 0);
        ctx.lineTo(0, 3.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.restore();

    ctx.beginPath();
    ctx.arc(0, 0, 6.2, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = '#1e293b';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(-face * 3.2, 0, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = c.team === 'B' ? '#e11d48' : '#2563eb';
    ctx.fill();
    ctx.restore();
  }

  drawSphish(ctx, c, opts = {}) {
    const { isSelected = false, setupSlot = null, equipCardsEnabled = false, timeSec = 0 } = opts;
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    if (c.stealthed) ctx.globalAlpha = 0.30;

    const r = c.radius;

    // Japanese Honeybee teammate cooldown aura ring
    if (c.species.teammateCdRate > 1.0 && setupSlot === null) {
      const auraR = c.species.auraRange ?? 135;
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, auraR, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(250, 204, 21, 0.06)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(234, 179, 8, 0.38)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 6]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Setup selection ring
    if (isSelected) {
      ctx.beginPath();
      ctx.arc(0, 0, r + 10, 0, Math.PI * 2);
      ctx.strokeStyle = c.team === 'B' ? '#e11d48' : '#0284c7';
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Status Auras (Frenzy, Venom, Pufferfish % Poison, Deer/Ox Charge)
    if (c.frenzyActive) {
      ctx.beginPath();
      ctx.arc(0, 0, r + 8, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(225, 29, 72, 0.72)';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    if (c.venomTimer > 0) {
      ctx.beginPath();
      ctx.arc(0, 0, r + 7, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(22, 163, 74, 0.78)';
      ctx.lineWidth = 2;
      ctx.setLineDash([3, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (c.pctPoisonTimer > 0) {
      ctx.beginPath();
      ctx.arc(0, 0, r + 9, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(147, 51, 234, 0.80)';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([4, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (c.chargeMeter >= 0.85 || c.deerChargeTimer > 0) {
      ctx.beginPath();
      ctx.arc(0, 0, r + 8, c.angle - 0.85, c.angle + 0.85);
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.92)';
      ctx.lineWidth = 3.5;
      ctx.stroke();
    }

    // Defense Shield Aura (only when equip cards enabled)
    if (equipCardsEnabled && c.defense.color) {
      ctx.beginPath();
      ctx.arc(0, 0, r + 5, 0, Math.PI * 2);
      ctx.strokeStyle = c.defense.color;
      ctx.lineWidth = 2.5;
      ctx.setLineDash(c.defense.id.includes('warp') ? [6, 4] : []);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    const cleanSprite = c.species.img ? this.getCleanSprite(c.species.img) : null;
    const facingLeft = Math.cos(c.angle) < 0;

    if (cleanSprite) {
      // --- FULL-SIZE IMAGE-BASED SPHISH (Horizontal flip, crisp dark inner rim) ---
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = c.hitFlash > 0 ? 'rgba(255,255,255,0.88)' : (c.color + '26');
      ctx.fill();

      ctx.save();
      if (facingLeft) ctx.scale(-1, 1);
      ctx.drawImage(cleanSprite, -r * 1.04, -r * 1.04, r * 2.08, r * 2.08);
      ctx.restore();

      // Subtle glass bubble highlight
      ctx.beginPath();
      ctx.ellipse(-r * 0.28, -r * 0.34, r * 0.24, r * 0.11, -0.6, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.34)';
      ctx.fill();

      // Crisp charcoal inner rim + team outer ring for high contrast against water
      ctx.beginPath();
      ctx.arc(0, 0, r - 1.2, 0, Math.PI * 2);
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = 'rgba(30, 41, 59, 0.55)';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, r + 0.8, 0, Math.PI * 2);
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = c.team === 'A' ? '#2563eb' : '#e11d48';
      ctx.stroke();
    } else {
      // --- PROCEDURAL FALLBACK ---
      ctx.save();
      ctx.rotate(c.angle);

      const grad = ctx.createRadialGradient(-r * 0.28, -r * 0.28, r * 0.12, 0, 0, r);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.28, c.hitFlash > 0 ? '#ffffff' : c.color);
      grad.addColorStop(1, c.hitFlash > 0 ? '#fecdd3' : c.color);

      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = c.team === 'A' ? '#2563eb' : '#e11d48';
      ctx.stroke();

      const animal = c.species.animal;
      if (animal === 'Bee') {
        ctx.fillStyle = 'rgba(15,23,42,0.75)';
        ctx.fillRect(-r * 0.45, -r * 0.78, r * 0.22, r * 1.56);
        ctx.fillRect(r * 0.05, -r * 0.82, r * 0.20, r * 1.64);
      } else if (animal === 'Hedgehog' || (animal === 'Pufferfish' && (c.puffedTimer > 0 || c.pufferBouncing))) {
        const spikes = 10;
        ctx.fillStyle = animal === 'Hedgehog' ? '#44403c' : '#b45309';
        for (let i = 0; i < spikes; i++) {
          const a = (i / spikes) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9);
          ctx.lineTo(Math.cos(a) * (r + 7), Math.sin(a) * (r + 7));
          ctx.lineTo(Math.cos(a + 0.22) * r * 0.9, Math.sin(a + 0.22) * r * 0.9);
          ctx.fill();
        }
      } else if (animal === 'Deer') {
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(r * 0.2, -r * 0.68); ctx.lineTo(r * 0.55, -r * 1.22);
        ctx.moveTo(r * 0.2, r * 0.68);  ctx.lineTo(r * 0.55, r * 1.22);
        ctx.stroke();
      } else if (animal === 'Crocodile') {
        ctx.fillStyle = c.color;
        ctx.fillRect(r * 0.55, -r * 0.30, r * 0.55, r * 0.60);
      } else if (animal === 'Dog') {
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.ellipse(-r * 0.1, -r * 0.86, r * 0.26, r * 0.16, -0.35, 0, Math.PI * 2);
        ctx.ellipse(-r * 0.1, r * 0.86, r * 0.26, r * 0.16, 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(r * 0.85, 0, r * 0.14, 0, Math.PI * 2);
        ctx.fill();
      } else if (animal === 'Snake') {
        ctx.strokeStyle = c.color;
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-r * 0.78, 0);
        ctx.quadraticCurveTo(-r * 1.15, -r * 0.38, -r * 1.38, r * 0.12);
        ctx.stroke();
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(r * 0.85, 0); ctx.lineTo(r * 1.15, 0);
        ctx.lineTo(r * 1.28, -4);
        ctx.moveTo(r * 1.15, 0); ctx.lineTo(r * 1.28, 4);
        ctx.stroke();
      } else if (animal === 'Shark') {
        ctx.fillStyle = c.color;
        ctx.beginPath();
        ctx.moveTo(-r * 0.2, -r * 0.65);
        ctx.lineTo(-r * 0.48, -r * 1.32);
        ctx.lineTo(r * 0.12, -r * 0.75);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-r * 0.82, 0);
        ctx.lineTo(-r * 1.32, -r * 0.45);
        ctx.lineTo(-r * 1.12, 0);
        ctx.lineTo(-r * 1.32, r * 0.45);
        ctx.closePath();
        ctx.fill();
      } else if (animal === 'Ox') {
        ctx.strokeStyle = '#f1f5f9';
        ctx.lineWidth = 3.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(r * 0.35, -r * 0.58);
        ctx.quadraticCurveTo(r * 0.88, -r * 1.15, r * 1.15, -r * 0.65);
        ctx.moveTo(r * 0.35, r * 0.58);
        ctx.quadraticCurveTo(r * 0.88, r * 1.15, r * 1.15, r * 0.65);
        ctx.stroke();
      }

      const eyeX = r * 0.40, eyeY = r * 0.33;
      for (const sign of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(eyeX, sign * eyeY, r * 0.22, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(eyeX + r * 0.08, sign * eyeY, r * 0.10, 0, Math.PI * 2);
        ctx.fillStyle = '#0f172a';
        ctx.fill();
      }
      ctx.restore();
    }

    // Rayman-style floating weapon hand (only when equip cards enabled)
    if (equipCardsEnabled) {
      this.drawRaymanWeaponHand(ctx, c, r, facingLeft, timeSec);
    }

    // Shield JPEG badge (only when equip cards enabled)
    if (equipCardsEnabled && c.defense.img) {
      const shieldSprite = this.getFlatSprite(c.defense.img);
      if (shieldSprite) {
        ctx.drawImage(shieldSprite, -r - 8, -9, 18, 18);
      }
    }

    // Frozen / Stunned / Held overlays
    if (c.frozenTimer > 0) {
      ctx.beginPath();
      ctx.arc(0, 0, r + 2, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(103, 232, 249, 0.45)';
      ctx.fill();
    } else if (c.stunTimer > 0) {
      ctx.beginPath();
      ctx.arc(0, 0, r + 2, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(251, 191, 36, 0.35)';
      ctx.fill();
    } else if (c.grabbedById) {
      ctx.beginPath();
      ctx.arc(0, 0, r + 3, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([4, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Overhead HP Bar & Status Tag (no leveling badge)
    ctx.globalAlpha = 1;
    const barW = 40;
    const barY = -r - 13;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.fillRect(-barW / 2, barY, barW, 5);
    const pct = Math.max(0, c.hp / c.maxHp);
    ctx.fillStyle = pct > 0.5 ? '#22c55e' : (pct > 0.25 ? '#f59e0b' : '#ef4444');
    ctx.fillRect(-barW / 2, barY, barW * pct, 5);

    if (setupSlot !== null) {
      ctx.font = 'bold 11px Inter';
      ctx.fillStyle = isSelected ? (c.team === 'B' ? '#e11d48' : '#0284c7') : '#1e293b';
      ctx.textAlign = 'center';
      ctx.fillText(`#${setupSlot} • ${c.species.animal}`, 0, barY - 5);
    } else if (c.statusTag) {
      ctx.font = 'bold 10px Inter';
      ctx.fillStyle = '#1e293b';
      ctx.textAlign = 'center';
      ctx.fillText(c.statusTag, 0, barY - 4);
    }

    ctx.restore();
  }
}
