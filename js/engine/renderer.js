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

export class SphishRenderer {
  constructor() {
    this.rawImages = new Map();
    this.bakedCache = new Map();
  }

  loadImage(src) {
    if (this.rawImages.has(src)) return this.rawImages.get(src);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = src;
    this.rawImages.set(src, img);
    return img;
  }

  getBakedSprite(src, radii = DEFAULT_SPHERE_RADII, shapeKey = 'sphere') {
    const cacheKey = `${src}|${shapeKey}`;
    if (this.bakedCache.has(cacheKey)) return this.bakedCache.get(cacheKey);

    const img = this.loadImage(src);
    if (!img.complete || img.naturalWidth === 0) return null;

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

  drawSphish(ctx, c) {
    ctx.save();
    ctx.translate(c.x, c.y);
    if (c.stealthed) ctx.globalAlpha = 0.30;

    // Defense Shield Aura
    if (c.defense.color) {
      ctx.beginPath();
      ctx.arc(0, 0, c.radius + 5, 0, Math.PI * 2);
      ctx.strokeStyle = c.defense.color;
      ctx.lineWidth = 2.5;
      ctx.setLineDash(c.defense.id.includes('warp') ? [6, 4] : []);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    const r = c.radius;
    const baked = c.species.img
      ? this.getBakedSprite(c.species.img, c.shapeRadii || DEFAULT_SPHERE_RADII, c.shapeKey || 'sphere')
      : null;

    if (baked) {
      // --- IMAGE-BASED SPHISH (Horizontal flip, never upside-down) ---
      const facingLeft = Math.cos(c.angle) < 0;
      const radii = c.shapeRadii || DEFAULT_SPHERE_RADII;

      // Custom paint backing contour
      ctx.beginPath();
      for (let i = 0; i <= radii.length; i++) {
        const a = (i / radii.length) * Math.PI * 2;
        const rad = radii[i % radii.length] * r;
        const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
        i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = c.hitFlash > 0 ? 'rgba(255,255,255,0.85)' : (c.color + '33');
      ctx.fill();
      ctx.lineWidth = c.isWild ? 1.5 : 2.5;
      ctx.strokeStyle = c.team === 'A' ? '#2563eb' : (c.team === 'B' ? '#e11d48' : '#64748b');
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

      // Floating Weapon Hand
      if (!c.isWild) {
        const face = facingLeft ? -1 : 1;
        const swingOffset = c.swingAnim > 0 ? Math.sin(c.swingAnim * 25) * 0.5 : 0;
        ctx.save();
        ctx.translate(face * (r + 5), r * 0.2);
        ctx.rotate(swingOffset * face);
        ctx.fillStyle = c.attack.color;
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 1.2;
        ctx.fillRect(face > 0 ? 0 : -12, -3, 12, 6);
        ctx.strokeRect(face > 0 ? 0 : -12, -3, 12, 6);
        ctx.restore();
      }
    } else {
      // --- PROCEDURAL FALLBACK (Species without image yet) ---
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
      ctx.lineWidth = c.isWild ? 1.5 : 2.5;
      ctx.strokeStyle = c.team === 'A' ? '#2563eb' : (c.team === 'B' ? '#e11d48' : '#64748b');
      ctx.stroke();

      if (c.species.animal === 'Bee') {
        ctx.fillStyle = 'rgba(15,23,42,0.75)';
        ctx.fillRect(-r * 0.45, -r * 0.85, r * 0.24, r * 1.7);
        ctx.fillRect(r * 0.05, -r * 0.9, r * 0.22, r * 1.8);
      } else if (c.species.animal === 'Hedgehog' || (c.species.animal === 'Pufferfish' && c.puffedTimer > 0)) {
        const spikes = c.curledTimer > 0 ? 12 : 8;
        ctx.fillStyle = c.species.animal === 'Hedgehog' ? '#44403c' : '#b45309';
        for (let i = 0; i < spikes; i++) {
          const a = (i / spikes) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          ctx.lineTo(Math.cos(a) * (r + 7), Math.sin(a) * (r + 7));
          ctx.lineTo(Math.cos(a + 0.22) * r, Math.sin(a + 0.22) * r);
          ctx.fill();
        }
      } else if (c.species.animal === 'Deer') {
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(r * 0.2, -r * 0.7); ctx.lineTo(r * 0.55, -r * 1.25);
        ctx.moveTo(r * 0.2, r * 0.7);  ctx.lineTo(r * 0.55, r * 1.25);
        ctx.stroke();
      } else if (c.species.animal === 'Crocodile') {
        ctx.fillStyle = c.color;
        ctx.fillRect(r * 0.6, -r * 0.32, r * 0.55, r * 0.64);
      }

      if (!c.isWild) {
        const swingOffset = c.swingAnim > 0 ? Math.sin(c.swingAnim * 25) * 0.5 : 0;
        ctx.save();
        ctx.rotate(swingOffset);
        ctx.fillStyle = c.attack.color;
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 1.2;
        if (c.attack.type === 'ranged') {
          ctx.fillRect(r * 0.75, -3.5, 13, 7);
          ctx.strokeRect(r * 0.75, -3.5, 13, 7);
        } else {
          ctx.beginPath();
          ctx.moveTo(r * 0.8, -3); ctx.lineTo(r + 16, 0); ctx.lineTo(r * 0.8, 3);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
        }
        ctx.restore();
      }

      const eyeX = r * 0.42, eyeY = r * 0.34;
      for (const sign of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(eyeX, sign * eyeY, r * 0.24, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(eyeX + r * 0.08, sign * eyeY, r * 0.11, 0, Math.PI * 2);
        ctx.fillStyle = '#0f172a';
        ctx.fill();
      }
      ctx.restore();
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
    const barW = c.isWild ? 28 : 38;
    const barY = -r - 13;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.fillRect(-barW / 2, barY, barW, 5);
    const pct = Math.max(0, c.hp / c.maxHp);
    ctx.fillStyle = pct > 0.5 ? '#22c55e' : (pct > 0.25 ? '#f59e0b' : '#ef4444');
    ctx.fillRect(-barW / 2, barY, barW * pct, 5);

    if (!c.isWild && c.level > 1) {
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

    ctx.restore();
  }
}
