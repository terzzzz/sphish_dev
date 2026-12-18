// File: js/engine/renderer.js
// Summary: Top-down warrior renderer with gap-based 21:9 4-emotion sprite slicing,
//          uniform bubble scale-locking, cel-shaded procedural limbs, and foreground grapple clamps.

export class SphishRenderer {
  constructor() {
    this.rawImages = new Map();
    this.failedImages = new Set();
    this.frameCache = new Map(); // src -> [normal, fierce, hurt, stunned]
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

  // Finds 4 horizontal bubble segments separated by pure-white columns (falls back to w / 4)
  detectHorizontalSlices(img) {
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    const scanW = Math.min(600, w);
    const scanH = Math.max(40, Math.round(h * (scanW / w)));

    const c = document.createElement('canvas');
    c.width = scanW;
    c.height = scanH;
    const sCtx = c.getContext('2d', { willReadFrequently: true });
    sCtx.drawImage(img, 0, 0, scanW, scanH);
    const d = sCtx.getImageData(0, 0, scanW, scanH).data;

    const colHasInk = new Uint8Array(scanW);
    for (let x = 0; x < scanW; x++) {
      for (let y = 0; y < scanH; y++) {
        const p = (y * scanW + x) * 4;
        if (Math.min(d[p], d[p + 1], d[p + 2]) < 228) {
          colHasInk[x] = 1;
          break;
        }
      }
    }

    const segs = [];
    let start = -1;
    for (let x = 0; x <= scanW; x++) {
      const ink = x < scanW ? colHasInk[x] : 0;
      if (ink && start === -1) {
        start = x;
      } else if (!ink && start !== -1) {
        if (x - start > scanW * 0.06) segs.push({ x0: start, x1: x });
        start = -1;
      }
    }

    if (segs.length === 4) {
      const ratio = w / scanW;
      return segs.map(s => {
        const pad = 6;
        const sx = Math.max(0, Math.floor(s.x0 * ratio) - pad);
        const ex = Math.min(w, Math.ceil(s.x1 * ratio) + pad);
        return { sx, sw: Math.max(1, ex - sx) };
      });
    }

    const sliceW = w / 4;
    return [0, 1, 2, 3].map(i => ({ sx: i * sliceW, sw: sliceW }));
  }

  // Border flood-fill removes ONLY exterior white background, returning cleaned canvas + tight bounds
  cleanSliceRaw(img, sx, sy, sw, sh) {
    const workSize = 220;
    const tmp = document.createElement('canvas');
    tmp.width = workSize;
    tmp.height = workSize;
    const tCtx = tmp.getContext('2d', { willReadFrequently: true });
    tCtx.imageSmoothingEnabled = true;
    tCtx.imageSmoothingQuality = 'high';

    tCtx.fillStyle = '#ffffff';
    tCtx.fillRect(0, 0, workSize, workSize);
    const fitScale = Math.min((workSize - 8) / sw, (workSize - 8) / sh);
    const drawW = sw * fitScale;
    const drawH = sh * fitScale;
    tCtx.drawImage(img, sx, sy, sw, sh, (workSize - drawW) * 0.5, (workSize - drawH) * 0.5, drawW, drawH);

    const imgData = tCtx.getImageData(0, 0, workSize, workSize);
    const d = imgData.data;
    const total = workSize * workSize;
    const visited = new Uint8Array(total);
    const queue = new Int32Array(total);
    let head = 0, tail = 0;

    const isBgWhite = (idx) => {
      const p = idx * 4;
      const r = d[p], g = d[p + 1], b = d[p + 2];
      const minCh = Math.min(r, g, b);
      const maxCh = Math.max(r, g, b);
      return minCh > 232 && (maxCh - minCh) < 22;
    };

    const enqueue = (x, y) => {
      const idx = y * workSize + x;
      if (visited[idx] || !isBgWhite(idx)) return;
      visited[idx] = 1;
      queue[tail++] = idx;
    };

    for (let x = 0; x < workSize; x++) {
      enqueue(x, 0);
      enqueue(x, workSize - 1);
    }
    for (let y = 0; y < workSize; y++) {
      enqueue(0, y);
      enqueue(workSize - 1, y);
    }

    while (head < tail) {
      const idx = queue[head++];
      d[idx * 4 + 3] = 0;
      const x = idx % workSize;
      const y = (idx - x) / workSize;
      if (x > 0) enqueue(x - 1, y);
      if (x < workSize - 1) enqueue(x + 1, y);
      if (y > 0) enqueue(x, y - 1);
      if (y < workSize - 1) enqueue(x, y + 1);
    }

    let minX = workSize, minY = workSize, maxX = -1, maxY = -1;
    for (let y = 0; y < workSize; y++) {
      for (let x = 0; x < workSize; x++) {
        const idx = y * workSize + x;
        const p = idx * 4;
        if (d[p + 3] === 0) continue;

        const minCh = Math.min(d[p], d[p + 1], d[p + 2]);
        if (minCh > 218) {
          const touchesBg =
            (x > 0 && visited[idx - 1]) ||
            (x < workSize - 1 && visited[idx + 1]) ||
            (y > 0 && visited[idx - workSize]) ||
            (y < workSize - 1 && visited[idx + workSize]);
          if (touchesBg) d[p + 3] = Math.round(d[p + 3] * 0.35);
        }

        if (d[p + 3] > 35) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    tCtx.putImageData(imgData, 0, 0);

    const bw = maxX >= minX ? (maxX - minX + 1) : workSize;
    const bh = maxY >= minY ? (maxY - minY + 1) : workSize;
    return { canvas: tmp, minX, minY, bw, bh, fitScale };
  }

  getExpressionFrames(src) {
    if (!src || this.failedImages.has(src)) return null;
    if (this.frameCache.has(src)) return this.frameCache.get(src);

    const img = this.loadImage(src);
    if (!img || !img.complete || img.naturalWidth === 0) return null;

    const w = img.naturalWidth;
    const h = img.naturalHeight;
    const outSize = 192;

    if (w / h >= 1.6) {
      const slices = this.detectHorizontalSlices(img);
      const rawFrames = slices.map(s => this.cleanSliceRaw(img, s.sx, 0, s.sw, h));

      // Lock all 4 frames to one shared world scale & bottom baseline so bubbles never size-pop
      let maxRealSpan = 1;
      for (const rf of rawFrames) {
        maxRealSpan = Math.max(maxRealSpan, rf.bw / rf.fitScale, rf.bh / rf.fitScale);
      }
      const targetSpan = outSize * 0.94;

      const frames = rawFrames.map(rf => {
        const out = document.createElement('canvas');
        out.width = outSize;
        out.height = outSize;
        const oCtx = out.getContext('2d');
        oCtx.imageSmoothingEnabled = true;
        oCtx.imageSmoothingQuality = 'high';
        oCtx.filter = 'saturate(1.16) contrast(1.06)';

        const scale = (targetSpan / maxRealSpan) / rf.fitScale;
        const dw = rf.bw * scale;
        const dh = rf.bh * scale;
        const dx = (outSize - dw) * 0.5;
        const dy = outSize * 0.96 - dh; // Anchor bottom of bubble uniformly
        oCtx.drawImage(rf.canvas, rf.minX, rf.minY, rf.bw, rf.bh, dx, dy, dw, dh);
        oCtx.filter = 'none';
        return out;
      });

      this.frameCache.set(src, frames);
      return frames;
    }

    // Single 1:1 portrait fallback
    const rf = this.cleanSliceRaw(img, 0, 0, w, h);
    const out = document.createElement('canvas');
    out.width = outSize;
    out.height = outSize;
    const oCtx = out.getContext('2d');
    oCtx.imageSmoothingEnabled = true;
    oCtx.imageSmoothingQuality = 'high';
    const scale = Math.min((outSize * 0.94) / rf.bw, (outSize * 0.94) / rf.bh);
    const dw = rf.bw * scale;
    const dh = rf.bh * scale;
    oCtx.drawImage(rf.canvas, rf.minX, rf.minY, rf.bw, rf.bh, (outSize - dw) * 0.5, (outSize - dh) * 0.5, dw, dh);

    const frames = [out, out, out, out];
    this.frameCache.set(src, frames);
    return frames;
  }

  getEmotionIndex(c) {
    if (c.grabbedById || c.hitFlash > 0) return 2; // Hurt / Pain
    if (c.stunTimer > 0) return 3;                 // Stunned / Dizzy
    if (
      c.grappleTargetId ||
      c.deathRollTargetId ||
      c.swingAnim > 0 ||
      c.deerChargeTimer > 0 ||
      c.chargeMeter >= 0.85 ||
      c.frenzyActive ||
      c.pufferBouncing
    ) {
      return 1;                                    // Fierce / Attacking
    }
    return 0;                                      // Normal
  }

  // Cel-shaded serrated Mantis scythe arm (used for both idle stance and foreground clamp)
  drawSerratedScytheArm(ctx, side, upperLen, foreLen, spreadAng, bendAng, color) {
    ctx.save();
    ctx.rotate(side * spreadAng);

    // 1. Upper arm segment
    ctx.fillStyle = color;
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2.4;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.roundRect(0, -4.5, upperLen, 9, 4);
    ctx.fill();
    ctx.stroke();

    // 2. Serrated scythe blade pivoting inward
    ctx.translate(upperLen - 2, 0);
    ctx.rotate(-side * bendAng);

    // Pale-yellow inner spines along the clamping edge
    ctx.fillStyle = '#fef08a';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.4;
    for (let i = 1; i <= 3; i++) {
      const tx = (foreLen * 0.22) * i;
      ctx.beginPath();
      ctx.moveTo(tx - 3, -side * 3);
      ctx.lineTo(tx, -side * 9);
      ctx.lineTo(tx + 3, -side * 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Main curved scythe blade
    ctx.fillStyle = color;
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-2, -side * 4);
    ctx.quadraticCurveTo(foreLen * 0.55, side * 7, foreLen, -side * 2);
    ctx.quadraticCurveTo(foreLen * 0.50, -side * 4, -2, -side * 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Specular highlight along outer blade edge
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(4, side * 1.5);
    ctx.quadraticCurveTo(foreLen * 0.5, side * 4.5, foreLen * 0.85, 0);
    ctx.stroke();

    ctx.restore();
  }

  // Drawn AFTER all warriors so active Mantis grapple arms visibly wrap OVER the victim
  drawForegroundOverlays(ctx, state, timeSec) {
    for (const c of state.creatures) {
      if (c.hp <= 0 || !c.grappleTargetId) continue;
      const victim = state.creatures.find(o => o.id === c.grappleTargetId && o.hp > 0);
      if (!victim) continue;

      const r = c.radius;
      const vr = victim.radius;
      const ang = Math.atan2(victim.y - c.y, victim.x - c.x);
      const squeeze = c.swingAnim > 0 ? Math.abs(Math.sin(c.swingAnim * 24)) : 0;
      const armColor = c.color || '#65a30d';

      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(ang);

      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(r * 0.55, side * r * 0.45);
        const upperLen = r * 0.55 + vr * 0.72;
        const foreLen = vr * 1.15;
        const spread = 0.52 - squeeze * 0.14;
        const bend = 1.18 + squeeze * 0.24;
        this.drawSerratedScytheArm(ctx, side, upperLen, foreLen, spread, bend, armColor);
        ctx.restore();
      }
      ctx.restore();
    }
  }

  // Animated animal limbs / weapons drawn around the warrior body
  drawAnimalFeatures(ctx, c, instinctId, r, timeSec) {
    const facingLeft = Math.cos(c.angle) < 0;
    const swingPulse = c.swingAnim > 0 ? Math.sin(c.swingAnim * 24) : 0;

    ctx.save();
    ctx.rotate(c.angle);
    if (facingLeft) ctx.scale(1, -1);

    if (instinctId === 'mantis') {
      // When actively grappling, arms render in drawForegroundOverlays over the victim
      if (!c.grappleTargetId) {
        const reach = r * 0.42 + Math.abs(swingPulse) * 9 + Math.sin(timeSec * 6 + c.id) * 2;
        const spread = 0.55 - Math.abs(swingPulse) * 0.22;
        const bend = 1.05 + Math.abs(swingPulse) * 0.35;
        const armColor = c.color || '#65a30d';
        for (const side of [-1, 1]) {
          ctx.save();
          ctx.translate(r * 0.52, side * r * 0.42);
          this.drawSerratedScytheArm(ctx, side, reach, r * 0.85, spread, bend, armColor);
          ctx.restore();
        }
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

  // Procedural fallback anime face (used only when no species .jpeg exists yet)
  drawAnimeFace(ctx, c, r, facingLeft, timeSec) {
    const faceDir = facingLeft ? -1 : 1;
    const fx = faceDir * r * 0.22;
    const fy = -r * 0.05;
    const emo = this.getEmotionIndex(c);

    ctx.save();
    ctx.translate(fx, fy);

    const eyeGap = r * 0.31;
    const eyeR = Math.max(3.6, r * 0.19);

    if (emo === 2) {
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
    } else if (emo === 3) {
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
      const isFierce = emo === 1;
      for (const s of [-1, 1]) {
        const ex = s * eyeGap;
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

    const speedMag = Math.hypot(c.vx || 0, c.vy || 0);
    const walkBob = speedMag > 12 ? Math.abs(Math.sin(timeSec * 12 + c.id)) * -3.2 : 0;
    const jitterX = (c.grabbedById || c.hitFlash > 0) ? (Math.random() - 0.5) * 4.5 : 0;
    const jitterY = (c.grabbedById || c.hitFlash > 0) ? (Math.random() - 0.5) * 4.5 : 0;

    ctx.save();
    ctx.translate(c.x + jitterX, c.y + jitterY);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    if (c.stealthed) ctx.globalAlpha = 0.35;

    // 1. Ground contact shadow
    ctx.beginPath();
    ctx.ellipse(0, r * 0.78, r * 0.86, r * 0.34, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
    ctx.fill();

    // 2. Team facing chevron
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

    if (isSelected) {
      ctx.beginPath();
      ctx.arc(0, 0, r + 11, 0, Math.PI * 2);
      ctx.strokeStyle = teamColor;
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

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

    // Status Auras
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

    // 4. Sprite Sheet Expression Frame OR Procedural Cartoon Fallback
    const frames = c.species.img ? this.getExpressionFrames(c.species.img) : null;
    if (frames) {
      const emoIdx = this.getEmotionIndex(c);
      const frame = frames[emoIdx] || frames[0];

      ctx.save();
      if (facingLeft) ctx.scale(-1, 1);
      ctx.drawImage(frame, -r * 1.15, -r * 1.24, r * 2.30, r * 2.30);
      ctx.restore();

      if (c.hitFlash > 0) {
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.04, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.fill();
      }

      ctx.beginPath();
      ctx.arc(0, 0, r + 2.2, 0, Math.PI * 2);
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = teamColor;
      ctx.stroke();
    } else {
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

      if (activeInstinct === 'bee') {
        ctx.save();
        ctx.clip();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
        ctx.fillRect(-r * 0.52, -r, r * 0.22, r * 2);
        ctx.fillRect(-r * 0.04, -r, r * 0.20, r * 2);
        ctx.restore();
      }

      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = teamColor;
      ctx.fillRect(-r, r * 0.42, r * 2, r * 0.26);
      ctx.restore();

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

      this.drawAnimeFace(ctx, c, r, facingLeft, timeSec);
    }

    ctx.restore(); // end bob + squash/stretch

    // Stunned / Held overlays
    if (c.stunTimer > 0) {
      ctx.beginPath();
      ctx.arc(0, 0, r + 4, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(251, 191, 36, 0.25)';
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
