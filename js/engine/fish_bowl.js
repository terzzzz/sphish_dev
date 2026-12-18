// File: js/engine/fish_bowl.js
// Summary: Top-down horizontal oval arena with cropped left/right walls (no water/drain),
//          2D boundary clamping, Team A/B setup zones, and top-down vision telegraphs.

export function updateBowlGeometry(state, canvas, ctx, wrapper) {
  const rect = wrapper.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  state.width = Math.max(320, rect.width);
  state.height = Math.max(320, rect.height);
  canvas.width = Math.floor(state.width * dpr);
  canvas.height = Math.floor(state.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const padX = 20;
  const padY = 20;
  const maxW = state.width - padX * 2;
  const maxH = state.height - padY * 2;

  // Horizontal oval (rx > ry) with left & right tips cropped into flat endlines
  const cropHalfW = Math.min(maxW * 0.5, maxH * 0.80);
  const rx = cropHalfW / 0.84;
  const ry = Math.min(maxH * 0.5, cropHalfW * 0.64);
  const cx = state.width * 0.5;
  const cy = state.height * 0.5;

  const leftX = cx - cropHalfW;
  const rightX = cx + cropHalfW;
  const topY = cy - ry;
  const bottomY = cy + ry;

  state.bowl = {
    cx,
    cy,
    rx,
    ry,
    cropHalfW,
    R: cropHalfW, // Legacy alias for existing spawn offset math
    leftX,
    rightX,
    topY,
    bottomY,
    floorHalfW: cropHalfW
  };
}

export function getArenaHalfHeightAtX(bowl, x) {
  const dx = (x - bowl.cx) / bowl.rx;
  if (Math.abs(dx) >= 1) return 0;
  return bowl.ry * Math.sqrt(1 - dx * dx);
}

export function getBowlHalfWidthAtY(bowl, y) {
  const dy = (y - bowl.cy) / bowl.ry;
  if (Math.abs(dy) >= 1) return 0;
  const ellipseHalfW = bowl.rx * Math.sqrt(1 - dy * dy);
  return Math.min(bowl.cropHalfW, ellipseHalfW);
}

export function getWaterSurfaceY(state) {
  // No water in top-down arena; returns top arena edge for legacy callers
  return state.bowl.topY;
}

export function constrainToBowl(state, c) {
  const { cx, cy, leftX, rightX } = state.bowl;
  const pad = c.radius + 4;

  // 1. Flat cropped left & right walls
  if (c.x < leftX + pad) {
    c.x = leftX + pad;
    if (c.vx < 0) c.vx *= -0.45;
  } else if (c.x > rightX - pad) {
    c.x = rightX - pad;
    if (c.vx > 0) c.vx *= -0.45;
  }

  // 2. Curved top & bottom oval sidelines
  const maxHalfH = Math.max(4, getArenaHalfHeightAtX(state.bowl, c.x) - pad);
  if (c.y < cy - maxHalfH) {
    c.y = cy - maxHalfH;
    if (c.vy < 0) c.vy *= -0.45;
  } else if (c.y > cy + maxHalfH) {
    c.y = cy + maxHalfH;
    if (c.vy > 0) c.vy *= -0.45;
  }
}

export function clampToLeftHalf(state, x, y, radius) {
  const { cx, cy, leftX } = state.bowl;
  const pad = radius + 6;
  const minX = leftX + pad;
  const maxX = Math.max(minX, cx - pad);
  const clampedX = Math.max(minX, Math.min(maxX, x));

  const maxHalfH = Math.max(4, getArenaHalfHeightAtX(state.bowl, clampedX) - pad);
  const clampedY = Math.max(cy - maxHalfH, Math.min(cy + maxHalfH, y));
  return { x: clampedX, y: clampedY };
}

export function clampToRightHalf(state, x, y, radius) {
  const { cx, cy, rightX } = state.bowl;
  const pad = radius + 6;
  const maxX = rightX - pad;
  const minX = Math.min(maxX, cx + pad);
  const clampedX = Math.max(minX, Math.min(maxX, x));

  const maxHalfH = Math.max(4, getArenaHalfHeightAtX(state.bowl, clampedX) - pad);
  const clampedY = Math.max(cy - maxHalfH, Math.min(cy + maxHalfH, y));
  return { x: clampedX, y: clampedY };
}

export function buildArenaPath(ctx, bowl) {
  const { cx, cy, rx, ry, cropHalfW } = bowl;
  const cosA = Math.min(0.999, cropHalfW / rx);
  const alpha = Math.acos(cosA); // angle where ellipse meets vertical crop lines

  ctx.beginPath();
  // Bottom arc (right-bottom -> left-bottom)
  ctx.ellipse(cx, cy, rx, ry, 0, alpha, Math.PI - alpha, false);
  // Left flat vertical wall (left-bottom -> left-top)
  ctx.lineTo(cx - cropHalfW, cy - ry * Math.sin(alpha));
  // Top arc (left-top -> right-top)
  ctx.ellipse(cx, cy, rx, ry, 0, Math.PI + alpha, Math.PI * 2 - alpha, false);
  // Right flat vertical wall closes automatically
  ctx.closePath();
}

export function drawPlacementOverlay(ctx, state) {
  if (state.phase !== 'SETUP') return;
  const { cx, topY, bottomY, leftX, rightX, cropHalfW } = state.bowl;

  ctx.save();
  buildArenaPath(ctx, state.bowl);
  ctx.clip();

  // Team A left half tint
  ctx.fillStyle = 'rgba(59, 130, 246, 0.12)';
  ctx.fillRect(leftX, topY, cropHalfW, bottomY - topY);

  // Team B right half tint
  ctx.fillStyle = 'rgba(244, 63, 94, 0.11)';
  ctx.fillRect(cx, topY, cropHalfW, bottomY - topY);

  // Zone Labels
  ctx.font = 'bold 12px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(29, 78, 216, 0.90)';
  ctx.fillText('BLUE TEAM (LEFT) — Drag & Click to Edit', cx - cropHalfW * 0.5, topY + 28);

  ctx.fillStyle = 'rgba(190, 18, 60, 0.90)';
  ctx.fillText('RED TEAM (RIGHT) — Drag & Click to Edit', cx + cropHalfW * 0.5, topY + 28);
  ctx.restore();
}

export function drawVisionArea(ctx, state, c) {
  if (!c || state.phase !== 'SETUP') return;
  const sp = c.species || {};
  const isB = c.team === 'B';
  const fillCol = isB ? 'rgba(244, 63, 94, 0.20)' : 'rgba(14, 165, 233, 0.20)';
  const strokeCol = isB ? 'rgba(225, 29, 72, 0.82)' : 'rgba(2, 132, 199, 0.82)';
  const textCol = isB ? '#9f1239' : '#0369a1';

  const { leftX, rightX } = state.bowl;
  const animal = (sp.animal || '').toLowerCase();
  const vType = sp.visionType || 'circle';

  let label = '';
  ctx.save();
  buildArenaPath(ctx, state.bowl);
  ctx.clip();

  ctx.fillStyle = fillCol;
  ctx.strokeStyle = strokeCol;
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 4]);

  if (vType === 'forward_strike_cone' || animal === 'mantis') {
    const range = sp.strikeRange ?? sp.visionRange ?? 54;
    const half = sp.visionHalfAngle ?? 0.65;
    ctx.beginPath();
    ctx.moveTo(c.x, c.y);
    ctx.arc(c.x, c.y, range + c.radius * 0.5, c.angle - half, c.angle + half);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    label = `👁️ Grapple Cone (${range}px)`;
  } else if (vType === 'short_forward_up' || animal === 'crocodile') {
    // Top-down Crocodile: wide frontal ambush arc (front + flanks)
    const range = sp.visionRange ?? 125;
    const wideHalf = 1.05; // ~±60° frontal + flank zone
    ctx.beginPath();
    ctx.moveTo(c.x, c.y);
    ctx.arc(c.x, c.y, range, c.angle - wideHalf, c.angle + wideHalf);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    label = `👁️ Ambush Arc (${range}px)`;
  } else if (vType === 'horizontal_infinite' || animal === 'bee') {
    const halfH = sp.visionHalfHeight ?? 32;
    const facingRight = Math.cos(c.angle) >= 0;
    const xStart = facingRight ? c.x : leftX;
    const width = facingRight ? (rightX - c.x) : (c.x - leftX);
    ctx.beginPath();
    ctx.rect(xStart, c.y - halfH, Math.max(0, width), halfH * 2);
    ctx.fill();
    ctx.stroke();
    label = '👁️ Lane Sightline';
  } else {
    const range = sp.visionRange ?? 135;
    ctx.beginPath();
    ctx.arc(c.x, c.y, range, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    label = `👁️ Detection (${range}px)`;
  }

  ctx.setLineDash([]);
  if (label) {
    ctx.font = 'bold 11px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = textCol;
    ctx.fillText(label, c.x, c.y + c.radius + 17);
  }
  ctx.restore();
}

export function drawBowlBack(ctx, state) {
  const { cx, cy, rx, ry, leftX, rightX, topY, bottomY, cropHalfW } = state.bowl;

  // Outer stadium drop shadow
  ctx.save();
  ctx.translate(0, 7);
  buildArenaPath(ctx, state.bowl);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
  ctx.fill();
  ctx.restore();

  // Turf floor clipped to cropped horizontal oval
  ctx.save();
  buildArenaPath(ctx, state.bowl);
  ctx.clip();

  const turfGrad = ctx.createRadialGradient(cx, cy, ry * 0.1, cx, cy, rx);
  turfGrad.addColorStop(0, '#bbf7d0');
  turfGrad.addColorStop(0.65, '#86efac');
  turfGrad.addColorStop(1, '#4ade80');
  ctx.fillStyle = turfGrad;
  ctx.fillRect(leftX - 4, topY - 4, cropHalfW * 2 + 8, ry * 2 + 8);

  // Subtle mowed vertical pitch stripes
  const stripeW = Math.max(36, cropHalfW / 5);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  for (let x = leftX; x < rightX; x += stripeW * 2) {
    ctx.fillRect(x, topY, stripeW, bottomY - topY);
  }

  // White pitch markings: halfway line, center circle, center spot, goal boxes
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.lineWidth = 2.5;

  // Halfway line
  ctx.beginPath();
  ctx.moveTo(cx, topY);
  ctx.lineTo(cx, bottomY);
  ctx.stroke();

  // Center circle
  const centerR = Math.min(58, ry * 0.28);
  ctx.beginPath();
  ctx.arc(cx, cy, centerR, 0, Math.PI * 2);
  ctx.stroke();

  // Center spot
  ctx.beginPath();
  ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.fill();

  // Left & right cropped endline boxes
  const boxW = Math.min(56, cropHalfW * 0.22);
  const boxH = Math.min(130, ry * 0.75);
  ctx.strokeRect(leftX, cy - boxH * 0.5, boxW, boxH);
  ctx.strokeRect(rightX - boxW, cy - boxH * 0.5, boxW, boxH);

  ctx.restore();
}

export function drawBowlFrontGlass(ctx, state) {
  // Crisp stadium wall rim on top
  ctx.save();
  buildArenaPath(ctx, state.bowl);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 5;
  ctx.stroke();

  buildArenaPath(ctx, state.bowl);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
}
