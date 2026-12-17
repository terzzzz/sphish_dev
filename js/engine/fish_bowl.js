// File: js/engine/fish_bowl.js
// Summary: Manages bowl geometry, water level, dry-floor clamping (DRY_REGULATION & SUDDEN_DEATH),
//          SETUP left/right placement bounds, and glass/water rendering.

export function updateBowlGeometry(state, canvas, ctx, wrapper) {
  const rect = wrapper.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  state.width = Math.max(300, rect.width);
  state.height = Math.max(360, rect.height);
  canvas.width = Math.floor(state.width * dpr);
  canvas.height = Math.floor(state.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const R = Math.min(state.width * 0.45, state.height * 0.45);
  const cx = state.width * 0.5;
  const cy = state.height * 0.51;
  const topY = cy - R * 0.72;
  const bottomY = cy + R * 0.84;
  const floorHalfW = Math.sqrt(Math.max(0, R * R - (bottomY - cy) * (bottomY - cy)));
  state.bowl = { cx, cy, R, topY, bottomY, floorHalfW };
}

export function getBowlHalfWidthAtY(bowl, y) {
  const dy = y - bowl.cy;
  if (Math.abs(dy) >= bowl.R) return 0;
  return Math.sqrt(bowl.R * bowl.R - dy * dy);
}

export function getWaterSurfaceY(state) {
  const { topY, bottomY } = state.bowl;
  const fullTop = topY + 14;
  return fullTop + (bottomY - fullTop) * (1 - state.waterLevel);
}

export function constrainToBowl(state, c) {
  const { cx, bottomY, topY } = state.bowl;
  const surfY = getWaterSurfaceY(state);
  const isDry = state.waterLevel <= 0
    || state.phase === 'DRY_REGULATION'
    || state.phase === 'SUDDEN_DEATH'
    || state.phase === 'DRY_FINALE';

  if (c.y > bottomY - c.radius) {
    c.y = bottomY - c.radius;
    if (c.vy > 0) c.vy *= -0.25;
  }

  const minY = isDry
    ? (bottomY - c.radius * 1.4)
    : Math.max(topY + c.radius, surfY + c.radius * 0.45);
  if (c.y < minY) {
    c.y = minY;
    if (c.vy < 0) c.vy *= -0.3;
  }

  const halfW = Math.max(0, getBowlHalfWidthAtY(state.bowl, c.y) - c.radius - 4);
  if (c.x < cx - halfW) {
    c.x = cx - halfW;
    if (c.vx < 0) c.vx *= -0.45;
  } else if (c.x > cx + halfW) {
    c.x = cx + halfW;
    if (c.vx > 0) c.vx *= -0.45;
  }
}

export function clampToLeftHalf(state, x, y, radius) {
  const { cx, bottomY } = state.bowl;
  const surfY = getWaterSurfaceY(state);
  const clampedY = Math.max(surfY + radius + 6, Math.min(bottomY - radius - 4, y));
  const halfW = Math.max(0, getBowlHalfWidthAtY(state.bowl, clampedY) - radius - 6);
  const minX = cx - halfW;
  const maxX = Math.max(minX, cx - radius - 6);
  const clampedX = Math.max(minX, Math.min(maxX, x));
  return { x: clampedX, y: clampedY };
}

export function clampToRightHalf(state, x, y, radius) {
  const { cx, bottomY } = state.bowl;
  const surfY = getWaterSurfaceY(state);
  const clampedY = Math.max(surfY + radius + 6, Math.min(bottomY - radius - 4, y));
  const halfW = Math.max(0, getBowlHalfWidthAtY(state.bowl, clampedY) - radius - 6);
  const maxX = cx + halfW;
  const minX = Math.min(maxX, cx + radius + 6);
  const clampedX = Math.max(minX, Math.min(maxX, x));
  return { x: clampedX, y: clampedY };
}

export function drawPlacementOverlay(ctx, state) {
  if (state.phase !== 'SETUP') return;
  const { cx, R, bottomY } = state.bowl;
  const surfY = getWaterSurfaceY(state);

  ctx.save();
  buildBowlPath(ctx, state.bowl);
  ctx.clip();

  // Team A left half highlight
  ctx.fillStyle = 'rgba(56, 189, 248, 0.13)';
  ctx.fillRect(cx - R, surfY, R, bottomY - surfY);

  // Team B right half highlight
  ctx.fillStyle = 'rgba(244, 63, 94, 0.10)';
  ctx.fillRect(cx, surfY, R, bottomY - surfY);

  // Vertical dashed divider line at center
  ctx.beginPath();
  ctx.setLineDash([7, 6]);
  ctx.moveTo(cx, surfY);
  ctx.lineTo(cx, bottomY);
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.75)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.setLineDash([]);

  // Zone Labels
  ctx.font = 'bold 12px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(3, 105, 161, 0.92)';
  ctx.fillText('TEAM A (LEFT) — Drag & Click to Edit', cx - R * 0.45, surfY + 22);

  ctx.fillStyle = 'rgba(190, 18, 60, 0.88)';
  ctx.fillText('TEAM B (RIGHT) — Drag & Click to Edit', cx + R * 0.45, surfY + 22);
  ctx.restore();
}

export function drawVisionArea(ctx, state, c) {
  if (!c || state.phase !== 'SETUP') return;
  const sp = c.species || {};
  const isB = c.team === 'B';
  const fillCol = isB ? 'rgba(244, 63, 94, 0.22)' : 'rgba(14, 165, 233, 0.22)';
  const strokeCol = isB ? 'rgba(225, 29, 72, 0.85)' : 'rgba(2, 132, 199, 0.85)';
  const textCol = isB ? '#9f1239' : '#0369a1';

  const { cx, R } = state.bowl;
  const vType = sp.visionType || 'circle';

  let label = '';
  ctx.save();
  buildBowlPath(ctx, state.bowl);
  ctx.clip();

  ctx.fillStyle = fillCol;
  ctx.strokeStyle = strokeCol;
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 4]);

  if (vType === 'forward_strike_cone') {
    const range = sp.visionRange ?? sp.strikeRange ?? 45;
    const half = sp.visionHalfAngle ?? 0.62;
    ctx.beginPath();
    ctx.moveTo(c.x, c.y);
    ctx.arc(c.x, c.y, range, c.angle - half, c.angle + half);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    label = `👁️ Strike Cone (${range}px)`;
  } else if (vType === 'short_forward_up') {
    const range = sp.visionRange ?? 115;
    const fwdHalf = sp.visionForwardHalfAngle ?? 0.55;
    const upHalf = sp.visionUpwardHalfAngle ?? 0.65;

    // Forward cone
    ctx.beginPath();
    ctx.moveTo(c.x, c.y);
    ctx.arc(c.x, c.y, range, c.angle - fwdHalf, c.angle + fwdHalf);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Upward cone
    ctx.beginPath();
    ctx.moveTo(c.x, c.y);
    ctx.arc(c.x, c.y, range, -Math.PI / 2 - upHalf, -Math.PI / 2 + upHalf);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    label = `👁️ Forward + Up (${range}px)`;
  } else if (vType === 'horizontal_infinite') {
    const halfH = sp.visionHalfHeight ?? 28;
    const facingRight = Math.cos(c.angle) >= 0;
    const xStart = facingRight ? c.x : (cx - R - 10);
    const width = facingRight ? (cx + R + 10 - c.x) : (c.x - (cx - R - 10));
    ctx.beginPath();
    ctx.rect(xStart, c.y - halfH, Math.max(0, width), halfH * 2);
    ctx.fill();
    ctx.stroke();
    label = '👁️ Horizontal Vision (∞)';
  } else {
    // Default / Deer fallback: 360° circular vision (135px)
    const range = sp.visionRange ?? 135;
    ctx.beginPath();
    ctx.arc(c.x, c.y, range, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    label = `👁️ 360° Vision (${range}px)`;
  }

  ctx.setLineDash([]);
  if (label) {
    ctx.font = 'bold 11px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = textCol;
    ctx.fillText(label, c.x, c.y + c.radius + 16);
  }
  ctx.restore();
}

function buildBowlPath(ctx, bowl) {
  const { cx, cy, R, topY, bottomY } = bowl;
  const topAng = Math.asin((topY - cy) / R);
  const botAng = Math.asin((bottomY - cy) / R);
  ctx.beginPath();
  ctx.arc(cx, cy, R, topAng, botAng, false);
  ctx.lineTo(cx - Math.cos(botAng) * R, bottomY);
  ctx.arc(cx, cy, R, Math.PI - botAng, Math.PI - topAng, false);
  ctx.closePath();
}

export function drawBowlBack(ctx, state) {
  const { cx, cy, R, topY, bottomY, floorHalfW } = state.bowl;
  const topHalfW = getBowlHalfWidthAtY(state.bowl, topY);

  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, bottomY + 10, floorHalfW * 1.05, 14, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.10)';
  ctx.fill();
  ctx.restore();

  ctx.save();
  buildBowlPath(ctx, state.bowl);
  ctx.clip();

  const bgGrad = ctx.createRadialGradient(cx, cy - R * 0.2, R * 0.1, cx, cy, R);
  bgGrad.addColorStop(0, 'rgba(255,255,255,0.65)');
  bgGrad.addColorStop(1, 'rgba(224,242,254,0.45)');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(cx - R, topY, R * 2, bottomY - topY);

  if (state.waterLevel > 0.002) {
    const surfY = getWaterSurfaceY(state);
    const waterGrad = ctx.createLinearGradient(0, surfY, 0, bottomY);
    waterGrad.addColorStop(0, 'rgba(56, 189, 248, 0.34)');
    waterGrad.addColorStop(1, 'rgba(2, 132, 199, 0.48)');

    ctx.beginPath();
    ctx.moveTo(cx - R, bottomY + 5);
    ctx.lineTo(cx - R, surfY);
    const waveAmp = state.waterLevel > 0.05 ? 3.5 : 1.2;
    for (let x = cx - R; x <= cx + R; x += 12) {
      ctx.lineTo(x, surfY + Math.sin(x * 0.045 + state.elapsed * 3.5) * waveAmp);
    }
    ctx.lineTo(cx + R, bottomY + 5);
    ctx.closePath();
    ctx.fillStyle = waterGrad;
    ctx.fill();

    ctx.beginPath();
    for (let x = cx - R; x <= cx + R; x += 12) {
      const wy = surfY + Math.sin(x * 0.045 + state.elapsed * 3.5) * waveAmp;
      x === cx - R ? ctx.moveTo(x, wy) : ctx.lineTo(x, wy);
    }
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.ellipse(cx, bottomY - 2, floorHalfW, 11, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(203, 213, 225, 0.45)';
  ctx.fill();

  ctx.beginPath();
  ctx.ellipse(cx, bottomY - 2, 18, 6, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#334155';
  ctx.fill();
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  ctx.beginPath();
  ctx.ellipse(cx, topY, topHalfW, 12, 0, Math.PI, Math.PI * 2);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
}

export function drawBowlFrontGlass(ctx, state) {
  const { cx, cy, R, topY } = state.bowl;
  const topHalfW = getBowlHalfWidthAtY(state.bowl, topY);

  ctx.save();
  buildBowlPath(ctx, state.bowl);
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.55)';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(cx, topY, topHalfW, 12, 0, 0, Math.PI);
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.72)';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, R - 10, Math.PI * 0.72, Math.PI * 1.15);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, R - 14, -Math.PI * 0.15, Math.PI * 0.22);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}
