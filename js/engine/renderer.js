export const DEFAULT_SPHERE_RADII = Array(36).fill(0.92);

function sampleRadius(radii, angle) {
  const n = radii.length;
  const norm = ((angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const pos = (norm / (Math.PI * 2)) * n;
  const i0 = Math.floor(pos) % n;
  const i1 = (i0 + 1) % n;
  const t = pos - Math.floor(pos);
  return radii[i0] * (1 - t) + radii[i1] * t;
}

function traceShapePath(ctx, radii, r) {
  ctx.beginPath();
  for (let i = 0; i <= radii.length; i++) {
    const a = (i / radii.length) * Math.PI * 2;
    const rad = radii[i % radii.length] * r;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  }
  ctx.closePath();
}

export class SphishRenderer {
  constructor() {
    this.rawImages = new Map();
    this.failedImages = new Set();
    this.bakedCache = new Map();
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

    const size = 64;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const sCtx = c.getContext('2d', { willReadFrequently: true });
    sCtx.drawImage(img, 0, 0, size, size);
    const imgData = sCtx.getImageData(0, 0, size, size);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i] > 240 && d[i + 1] > 240 && d[i + 2] > 240) {
        d[i + 3] = 0;
      }
    }
    sCtx.putImageData(imgData, 0, 0);
    this.flatCache.set(src, c);
    return c;
  }

  getBakedSprite(src, radii = DEFAULT_SPHERE_RADII, shapeKey = 'sphere') {
    if (!src || this.failedImages.has(src)) return null;
    const cacheKey = `${src}|${shapeKey}`;
    if (this.bakedCache.has(cacheKey)) return this.bakedCache.get(cacheKey);

    const img = this.loadImage(src);
    if (!img || !img.complete || img.naturalWidth === 0) return null;

    const size = 144;
    const half = size / 2;

    const srcCanvas = document.createElement('canvas');
    srcCanvas.width = size;
    srcCanvas.height = size;
    const sCtx = srcCanvas.getContext('2d', { willReadFrequently: true });
    sCtx.drawImage(img, 0, 0, size, size);
    const srcData = sCtx.getImageData(0, 0, size, size).data;

    const outCanvas = document.createElement('canvas');
    outCanvas.width = size;
    outCanvas.height = size;
    const oCtx = outCanvas.getContext('2d');
    const outImg = oCtx.createImageData(size, size);
    const dst = outImg.data;

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dx = (x - half) / half;
        const dy = (y - half) / half;
        const rDst = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx);
        const rMax = sampleRadius(radii, angle);
        if (rDst > rMax) continue;

        const u = rDst / rMax;
        const sx = Math.round(half + Math.cos(angle) * u * (half - 1));
        const sy = Math.round(half + Math.sin(angle) * u * (half - 1));
        const si = (sy * size + sx) * 4;
        const r = srcData[si], g = srcData[si + 1], b = srcData[si + 2], a = srcData[si + 3];

        // Auto-remove pure white JPEG background
        if (r > 240 && g > 240 && b > 240) continue;

        const di = (y * size + x) * 4;
        dst[di] = r; dst[di + 1] = g; dst[di + 2] = b; dst[di + 3] = a;
      }
    }

    oCtx.putImageData(outImg, 0, 0);
    this.bakedCache.set(cacheKey, outCanvas);
    return outCanvas;
  }

  drawWeaponHand(ctx, c, r, facingLeft) {
    const face = facingLeft ? -1 : 1;
    const swingOffset = c.swingAnim > 0 ? Math.sin(c.swingAnim * 25) * 0.5 : 0;
    const weaponSprite = c.attack.img ? this.getFlatSprite(c.attack.img) : null;

    ctx.save();
    if (facingLeft === null) {
      // Rotated mode (procedural body already rotated by c.angle)
      ctx.rotate(swingOffset);
      if (weaponSprite) {
        ctx.drawImage(weaponSprite, r * 0.65, -11, 22, 22);
      } else {
        ctx.fillStyle = c.attack.color;
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 1.2;
        if (c.attack.type === 'ranged') {
          ctx.fillRect(r * 0.75, -3.5, 13, 7);
          ctx.strokeRect(r * 0.75, -3.5, 13, 7);
        } else {
          ctx.beginPath();
          ctx.moveTo(r * 0.8, -3.5);
          ctx.lineTo(r + 17, 0);
          ctx.lineTo(r * 0.8, 3.5);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }
    } else {
      // Image-based non-rotating horizontal flip mode
      ctx.translate(face * (r + 5), r * 0.2);
      ctx.rotate(swingOffset * face);
      if (weaponSprite) {
        if (facingLeft) ctx.scale(-1, 1);
        ctx.drawImage(weaponSprite, -2, -11, 22, 22);
      } else {
        ctx.fillStyle = c.attack.color;
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 1.2;
        ctx.fillRect(face > 0 ? 0 : -13, -3, 13, 6);
        ctx.strokeRect(face > 0 ? 0 : -13, -3, 13, 6);
      }
    }
    ctx.restore();
  }

  drawSphish(ctx, c, opts = {}) {
    const { isSelected = false, setupSlot = null } = opts;
    ctx.save();
    ctx.translate(c.x, c.y);
    if (c.stealthed) ctx.globalAlpha = 0.30;

    const r = c.radius;
    const radii = c.shapeRadii || DEFAULT_SPHERE_RADII;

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

    // Status Auras (Frenzy, Venom, Ox Charge)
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
    if (c.chargeMeter >= 0.85) {
      ctx.beginPath();
      ctx.arc(0, 0, r + 8, c.angle - 0.85, c.angle + 0.85);
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.9)';
      ctx.lineWidth = 3.5;
      ctx.stroke();
    }

    // Defense Shield Aura
    if (c.defense.color) {
      ctx.beginPath();
      ctx.arc(0, 0, r + 5, 0, Math.PI * 2);
      ctx.strokeStyle = c.defense.color;
      ctx.lineWidth = 2.5;
      ctx.setLineDash(c.defense.id.includes('warp') ? [6, 4] : []);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    const baked = c.species.img
      ? this.getBakedSprite(c.species.img, radii, c.shapeKey || 'sphere')
      : null;

    if (baked) {
      // --- IMAGE-BASED SPHISH (Horizontal flip, never upside-down) ---
      const facingLeft = Math.cos(c.angle) < 0;

      traceShapePath(ctx, radii, r);
      ctx.fillStyle = c.hitFlash > 0 ? 'rgba(255,255,255,0.85)' : (c.color + '33');
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = c.team === 'A' ? '#2563eb' : '#e11d48';
      ctx.stroke();

      ctx.save();
      if (facingLeft) ctx.scale(-1, 1);
      ctx.drawImage(baked, -r, -r, r * 2, r * 2);
      ctx.restore();

      // Unified glass bubble highlight
      ctx.beginPath();
      ctx.ellipse(-r * 0.28, -r * 0.34, r * 0.26, r * 0.13, -0.6, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.48)';
      ctx.fill();

      this.drawWeaponHand(ctx, c, r, facingLeft);
    } else {
      // --- PROCEDURAL FALLBACK (Respects custom shapeRadii contour) ---
      ctx.save();
      ctx.rotate(c.angle);

      const grad = ctx.createRadialGradient(-r * 0.28, -r * 0.28, r * 0.12, 0, 0, r);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.28, c.hitFlash > 0 ? '#ffffff' : c.color);
      grad.addColorStop(1, c.hitFlash > 0 ? '#fecdd3' : c.color);

      traceShapePath(ctx, radii, r);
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
      } else if (animal === 'Hedgehog' || (animal === 'Pufferfish' && c.puffedTimer > 0)) {
        const spikes = c.curledTimer > 0 ? 12 : 8;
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
        // Ears + Snout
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
        // Wavy tail + forked tongue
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
        // Dorsal fin + tail fin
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
        // Curved bull horns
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

      this.drawWeaponHand(ctx, c, r, null);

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

    // Shield JPEG badge if uploaded
    if (c.defense.img) {
      const shieldSprite = this.getFlatSprite(c.defense.img);
      if (shieldSprite) {
        ctx.drawImage(shieldSprite, -r - 8, -9, 18, 18);
      }
    }

    // Frozen tint
    if (c.frozenTimer > 0) {
      ctx.beginPath();
      ctx.arc(0, 0, r + 2, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(103, 232, 249, 0.45)';
      ctx.fill();
    }

    // Overhead HP Bar & Status Tag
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
    } else {
      if (c.level > 1) {
        ctx.font = 'bold 9px Inter';
        ctx.fillStyle = '#0f172a';
        ctx.textAlign = 'left';
        ctx.fillText(`Lv.${c.level}`, barW / 2 + 3, barY + 5);
      }
      if (c.statusTag) {
        ctx.font = 'bold 10px Inter';
        ctx.fillStyle = '#1e293b';
        ctx.textAlign = 'center';
        ctx.fillText(c.statusTag, 0, barY - 4);
      }
    }

    ctx.restore();
  }
}
