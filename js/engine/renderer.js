
export const DEFAULT_SPHERE_RADII = Array(36).fill(0.85);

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
    img.crossOrigin = "anonymous";
    img.src = src;
    this.rawImages.set(src, img);
    return img;
  }

  // Warps the animal sprite radially to match a 36-spoke polar shape & removes white bg
  getBakedSprite(src, radii = DEFAULT_SPHERE_RADII, shapeKey = "sphere") {
    const cacheKey = `${src}|${shapeKey}`;
    if (this.bakedCache.has(cacheKey)) return this.bakedCache.get(cacheKey);

    const img = this.loadImage(src);
    if (!img.complete || img.naturalWidth === 0) return null;

    const size = 160;
    const half = size / 2;

    const srcCanvas = document.createElement("canvas");
    srcCanvas.width = size;
    srcCanvas.height = size;
    const sCtx = srcCanvas.getContext("2d", { willReadFrequently: true });
    sCtx.drawImage(img, 0, 0, size, size);
    const srcData = sCtx.getImageData(0, 0, size, size).data;

    const outCanvas = document.createElement("canvas");
    outCanvas.width = size;
    outCanvas.height = size;
    const oCtx = outCanvas.getContext("2d");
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

        // Map pixel from custom shape space back to unit circle in source image
        const u = rDst / rMax;
        const sx = Math.round(half + Math.cos(angle) * u * (half - 1));
        const sy = Math.round(half + Math.sin(angle) * u * (half - 1));
        const si = (sy * size + sx) * 4;

        const r = srcData[si], g = srcData[si + 1], b = srcData[si + 2], a = srcData[si + 3];
        // Key out flat white JPEG background
        if (r > 240 && g > 240 && b > 240) continue;

        const di = (y * size + x) * 4;
        dst[di] = r;
        dst[di + 1] = g;
        dst[di + 2] = b;
        dst[di + 3] = a;
      }
    }

    oCtx.putImageData(outImg, 0, 0);
    this.bakedCache.set(cacheKey, outCanvas);
    return outCanvas;
  }

  drawSphish(ctx, s) {
    const radii = s.shapeRadii || DEFAULT_SPHERE_RADII;
    const shapeKey = s.shapeKey || "sphere";
    const R = s.radius;

    ctx.save();
    ctx.translate(s.x, s.y);

    // 1. Custom paint backing shaped to the polar contour
    ctx.beginPath();
    for (let i = 0; i <= radii.length; i++) {
      const a = (i / radii.length) * Math.PI * 2;
      const r = radii[i % radii.length] * R;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = s.paintColor + "33";
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = s.paintColor;
    ctx.stroke();

    // 2. Deformed animal sprite (flipped horizontally when swimming left)
    ctx.save();
    if (s.vx < 0) ctx.scale(-1, 1);
    const baked = this.getBakedSprite(s.species.img, radii, shapeKey);
    if (baked) {
      ctx.drawImage(baked, -R, -R, R * 2, R * 2);
    }
    ctx.restore();

    // 3. Top-left glass bubble highlight (never flipped)
    ctx.beginPath();
    ctx.ellipse(-R * 0.3, -R * 0.35, R * 0.28, R * 0.14, -0.6, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.fill();

    // 4. Floating main hand (weapon anchor)
    const face = s.vx < 0 ? -1 : 1;
    const frontR = sampleRadius(radii, 0) * R;
    ctx.beginPath();
    ctx.arc(face * (frontR + 8), R * 0.25, 6, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.fill();
    ctx.strokeStyle = "#4b6b88";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // 5. Name tag
    ctx.fillStyle = "#e8f4ff";
    ctx.font = "11px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(s.species.name, 0, -R - 8);

    ctx.restore();
  }
}
