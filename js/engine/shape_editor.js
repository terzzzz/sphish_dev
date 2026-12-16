
const SPOKES = 36;
const R_MIN = 0.50;
const R_MAX = 1.00;

function makePolygonRadii(verts) {
  const radii = [];
  for (let i = 0; i < SPOKES; i++) {
    const a = (i / SPOKES) * Math.PI * 2;
    const dx = Math.cos(a), dy = Math.sin(a);
    let bestT = R_MAX;

    for (let j = 0; j < verts.length; j++) {
      const [px, py] = verts[j];
      const [qx, qy] = verts[(j + 1) % verts.length];
      const ex = qx - px, ey = qy - py;
      const denom = dx * ey - dy * ex;
      if (Math.abs(denom) < 1e-6) continue;
      const t = (px * ey - py * ex) / denom;
      const u = (px * dy - py * dx) / denom;
      if (t > 0 && u >= -0.001 && u <= 1.001 && t < bestT) bestT = t;
    }
    radii.push(Math.max(R_MIN, Math.min(R_MAX, bestT)));
  }
  return radii;
}

export const SHAPE_PRESETS = {
  sphere: Array(SPOKES).fill(0.90),
  parallelogram: makePolygonRadii([
    [0.64 + 0.22, -0.56],
    [0.64 - 0.22,  0.56],
    [-0.64 - 0.22, 0.56],
    [-0.64 + 0.22, -0.56]
  ]),
  star: Array.from({ length: SPOKES }, (_, i) => (i % 6 < 3 ? 0.98 : 0.58))
};

export class ShapeEditor {
  constructor(canvas, renderer, onChange) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.renderer = renderer;
    this.onChange = onChange;

    this.radii = [...SHAPE_PRESETS.sphere];
    this.shapeKey = 'sphere';
    this.customVersion = 1;
    this.previewSpecies = null;
    this.previewColor = '#63b84b';
    this.drawing = false;
    this.lastSpoke = null;

    this.bindEvents();
    this.draw();
  }

  setPreview(species, customColor) {
    this.previewSpecies = species;
    this.previewColor = customColor || species?.defaultColor || '#63b84b';
    if (species?.img) {
      const img = this.renderer.loadImage(species.img);
      if (img && !img.complete) img.addEventListener('load', () => this.draw(), { once: true });
    }
    this.draw();
  }

  setShape(radii, shapeKey = 'sphere') {
    if (Array.isArray(radii) && radii.length === SPOKES) {
      this.radii = [...radii];
    } else {
      this.radii = [...SHAPE_PRESETS.sphere];
    }
    this.shapeKey = shapeKey || 'sphere';
    this.draw();
  }

  setPreset(name) {
    if (!SHAPE_PRESETS[name]) return;
    this.radii = [...SHAPE_PRESETS[name]];
    this.shapeKey = name;
    this.emitChange();
    this.draw();
  }

  smooth() {
    const next = this.radii.map((_, i) => {
      const prev = this.radii[(i - 1 + SPOKES) % SPOKES];
      const curr = this.radii[i];
      const nxt = this.radii[(i + 1) % SPOKES];
      return prev * 0.25 + curr * 0.5 + nxt * 0.25;
    });
    this.radii = next;
    this.shapeKey = `custom_${++this.customVersion}`;
    this.emitChange();
    this.draw();
  }

  emitChange() {
    if (this.onChange) this.onChange([...this.radii], this.shapeKey);
  }

  bindEvents() {
    const getPoint = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left) * (this.canvas.width / rect.width);
      const y = (e.clientY - rect.top) * (this.canvas.height / rect.height);
      const cx = this.canvas.width / 2, cy = this.canvas.height / 2;
      const maxR = this.canvas.width * 0.44;
      const dx = x - cx, dy = y - cy;
      const angle = ((Math.atan2(dy, dx) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const spoke = Math.round((angle / (Math.PI * 2)) * SPOKES) % SPOKES;
      const rNorm = Math.max(R_MIN, Math.min(R_MAX, Math.hypot(dx, dy) / maxR));
      return { spoke, rNorm };
    };

    const applyStroke = (e) => {
      const { spoke, rNorm } = getPoint(e);
      if (this.lastSpoke !== null && this.lastSpoke !== spoke) {
        let diff = spoke - this.lastSpoke;
        if (diff > SPOKES / 2) diff -= SPOKES;
        if (diff < -SPOKES / 2) diff += SPOKES;
        const steps = Math.abs(diff);
        const startR = this.radii[this.lastSpoke];
        for (let s = 1; s <= steps; s++) {
          const idx = (this.lastSpoke + Math.sign(diff) * s + SPOKES) % SPOKES;
          this.radii[idx] = startR + (rNorm - startR) * (s / steps);
        }
      } else {
        this.radii[spoke] = rNorm;
      }
      this.lastSpoke = spoke;
      this.shapeKey = 'live_preview';
      this.draw();
    };

    this.canvas.addEventListener('pointerdown', (e) => {
      this.canvas.setPointerCapture(e.pointerId);
      this.drawing = true;
      this.lastSpoke = null;
      applyStroke(e);
    });
    this.canvas.addEventListener('pointermove', (e) => {
      if (this.drawing) applyStroke(e);
    });
    this.canvas.addEventListener('pointerup', () => {
      if (!this.drawing) return;
      this.drawing = false;
      this.lastSpoke = null;
      this.shapeKey = `custom_${++this.customVersion}`;
      this.emitChange();
      this.draw();
    });
  }

  draw() {
    const ctx = this.ctx;
    const w = this.canvas.width, h = this.canvas.height;
    const cx = w / 2, cy = h / 2, maxR = w * 0.44;
    ctx.clearRect(0, 0, w, h);

    // Allowed ring watermark (between R_MIN and R_MAX)
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, maxR * R_MAX, 0, Math.PI * 2);
    ctx.arc(cx, cy, maxR * R_MIN, 0, Math.PI * 2, true);
    ctx.fillStyle = 'rgba(14, 165, 233, 0.08)';
    ctx.fill();

    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(cx, cy, maxR * R_MAX, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, maxR * R_MIN, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Active shape contour fill
    ctx.save();
    ctx.translate(cx, cy);
    ctx.beginPath();
    for (let i = 0; i <= SPOKES; i++) {
      const a = (i / SPOKES) * Math.PI * 2;
      const r = this.radii[i % SPOKES] * maxR;
      i === 0 ? ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r) : ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fillStyle = this.previewColor + '28';
    ctx.fill();
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Live deformed species sprite preview
    if (this.previewSpecies?.img) {
      const key = 'live_preview';
      this.renderer.bakedCache.delete(`${this.previewSpecies.img}|${key}`);
      const baked = this.renderer.getBakedSprite(this.previewSpecies.img, this.radii, key);
      if (baked) ctx.drawImage(baked, -maxR, -maxR, maxR * 2, maxR * 2);
    }
    ctx.restore();
  }
}
