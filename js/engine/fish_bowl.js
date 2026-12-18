// File: js/engine/fish_bowl.js
// Summary: 7x7 tactical puzzle grid arena (exact center at 3,3) with full-board
//          free placement, mobile-responsive tile scaling, and N/E/S/W vision cones.

export const GRID_SIZE = 7;
export const CENTER_TILE = 3; // (3, 3) is the exact center of the 7x7 grid

// Cardinal facing helpers: 0=E, PI/2=S, PI=W, -PI/2=N
export const CARDINAL_ANGLES = {
  E: 0,
  S: Math.PI / 2,
  W: Math.PI,
  N: -Math.PI / 2
};

export function snapAngleToCardinal(angle) {
  const step = Math.PI / 2;
  return Math.round(angle / step) * step;
}

export function getCardinalDirFromAngle(angle) {
  const norm = ((angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  if (norm >= Math.PI * 0.25 && norm < Math.PI * 0.75) return 'S';
  if (norm >= Math.PI * 0.75 && norm < Math.PI * 1.25) return 'W';
  if (norm >= Math.PI * 1.25 && norm < Math.PI * 1.75) return 'N';
  return 'E';
}

export function updateBowlGeometry(state, canvas, ctx, wrapper) {
  const rect = wrapper.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  state.width = Math.max(300, Math.floor(rect.width));
  state.height = Math.max(300, Math.floor(rect.height));

  canvas.width = Math.floor(state.width * dpr);
  canvas.height = Math.floor(state.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // Fit a square 7x7 board cleanly inside both mobile portrait & desktop landscape
  const padX = Math.max(12, state.width * 0.04);
  const padY = Math.max(12, state.height * 0.04);
  const maxBoardPx = Math.min(state.width - padX * 2, state.height - padY * 2);
  const tileSize = Math.floor(maxBoardPx / GRID_SIZE);
  const boardPx = tileSize * GRID_SIZE;

  const leftX = Math.floor((state.width - boardPx) * 0.5);
  const topY = Math.floor((state.height - boardPx) * 0.5);
  const rightX = leftX + boardPx;
  const bottomY = topY + boardPx;
  const cx = leftX + boardPx * 0.5;
  const cy = topY + boardPx * 0.5;
  const halfW = boardPx * 0.5;

  // Scales warriors to fit neatly inside a tile on both phones and desktops
  const arenaScale = Math.max(0.45, Math.min(1.08, (tileSize * 0.36) / 24));

  state.grid = {
    size: GRID_SIZE,
    tileSize,
    boardPx,
    leftX,
    topY,
    rightX,
    bottomY
  };

  // Keep state.bowl populated for backwards compatibility with main.js / combat.js
  state.bowl = {
    cx,
    cy,
    rx: halfW,
    ry: halfW,
    cropHalfW: halfW,
    R: halfW,
    leftX,
    rightX,
    topY,
    bottomY,
    floorHalfW: halfW,
    arenaScale
  };
}

export function gridToPixel(state, gx, gy) {
  const { leftX, topY, tileSize } = state.grid;
  return {
    x: leftX + (gx + 0.5) * tileSize,
    y: topY + (gy + 0.5) * tileSize
  };
}

export function pixelToGrid(state, x, y) {
  const { leftX, topY, tileSize, size } = state.grid;
  const gx = Math.floor((x - leftX) / tileSize);
  const gy = Math.floor((y - topY) / tileSize);
  return {
    gx: Math.max(0, Math.min(size - 1, gx)),
    gy: Math.max(0, Math.min(size - 1, gy))
  };
}

export function snapToGrid(state, x, y) {
  const { gx, gy } = pixelToGrid(state, x, y);
  const p = gridToPixel(state, gx, gy);
  return { gx, gy, x: p.x, y: p.y };
}

// Full-board free placement: both clamps allow anywhere on the 7x7 grid
export function clampToBoard(state, x, y) {
  return snapToGrid(state, x, y);
}
export function clampToLeftHalf(state, x, y) {
  return snapToGrid(state, x, y);
}
export function clampToRightHalf(state, x, y) {
  return snapToGrid(state, x, y);
}

export function drawBowlBack(ctx, state) {
  const { leftX, topY, tileSize, boardPx, size } = state.grid;

  ctx.save();

  // Outer stadium frame shadow
  ctx.shadowColor = 'rgba(15, 23, 42, 0.18)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.roundRect(leftX - 8, topY - 8, boardPx + 16, boardPx + 16, 18);
  ctx.fill();
  ctx.shadowColor = 'transparent';

  // Inner turf grid backdrop
  ctx.beginPath();
  ctx.roundRect(leftX, topY, boardPx, boardPx, 10);
  ctx.clip();

  for (let gy = 0; gy < size; gy++) {
    for (let gx = 0; gx < size; gx++) {
      const tx = leftX + gx * tileSize;
      const ty = topY + gy * tileSize;
      const isDark = (gx + gy) % 2 === 1;
      const isCenter = gx === CENTER_TILE && gy === CENTER_TILE;

      ctx.fillStyle = isDark ? '#bbf7d0' : '#dcfce7';
      ctx.fillRect(tx, ty, tileSize, tileSize);

      // Subtle center-tile highlight for symmetrical puzzles (3,3)
      if (isCenter) {
        ctx.fillStyle = 'rgba(250, 204, 21, 0.28)';
        ctx.fillRect(tx, ty, tileSize, tileSize);
        ctx.strokeStyle = 'rgba(202, 138, 4, 0.55)';
        ctx.lineWidth = 2;
        ctx.strokeRect(tx + 2, ty + 2, tileSize - 4, tileSize - 4);
      }

      // Crisp tile border
      ctx.strokeStyle = 'rgba(22, 101, 52, 0.18)';
      ctx.lineWidth = 1;
      ctx.strokeRect(tx, ty, tileSize, tileSize);
    }
  }

  ctx.restore();
}

export function drawPlacementOverlay(ctx, state) {
  if (state.phase !== 'SETUP') return;
  const { leftX, topY, tileSize, boardPx, size } = state.grid;

  ctx.save();
  // Subtle coordinate labels along top & left edges (0..6) for puzzle building
  ctx.font = `700 ${Math.max(9, Math.min(11, tileSize * 0.18))}px Inter, sans-serif`;
  ctx.fillStyle = 'rgba(22, 101, 52, 0.45)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let i = 0; i < size; i++) {
    ctx.fillText(String(i), leftX + (i + 0.5) * tileSize, topY + 8);
    ctx.fillText(String(i), leftX + 8, topY + (i + 0.5) * tileSize);
  }

  // Soft hint border indicating full-board free placement
  ctx.strokeStyle = 'rgba(16, 185, 129, 0.55)';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.roundRect(leftX + 1, topY + 1, boardPx - 2, boardPx - 2, 10);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

export function drawVisionArea(ctx, state, fish) {
  if (!fish || !state.grid) return;
  const { tileSize, size } = state.grid;
  const { gx, gy } = pixelToGrid(state, fish.x, fish.y);
  const dir = getCardinalDirFromAngle(fish.angle);

  const dx = dir === 'E' ? 1 : (dir === 'W' ? -1 : 0);
  const dy = dir === 'S' ? 1 : (dir === 'N' ? -1 : 0);
  const rangeTiles = fish.species?.visionTiles ?? 2;

  ctx.save();
  for (let step = 1; step <= rangeTiles; step++) {
    const tx = gx + dx * step;
    const ty = gy + dy * step;
    if (tx < 0 || tx >= size || ty < 0 || ty >= size) break;

    const { x, y } = gridToPixel(state, tx, ty);
    ctx.fillStyle = fish.team === 'B'
      ? 'rgba(244, 63, 94, 0.28)'
      : 'rgba(59, 130, 246, 0.28)';
    ctx.strokeStyle = fish.team === 'B'
      ? 'rgba(225, 29, 72, 0.72)'
      : 'rgba(37, 99, 235, 0.72)';
    ctx.lineWidth = 2;

    ctx.fillRect(x - tileSize * 0.46, y - tileSize * 0.46, tileSize * 0.92, tileSize * 0.92);
    ctx.strokeRect(x - tileSize * 0.46, y - tileSize * 0.46, tileSize * 0.92, tileSize * 0.92);
  }
  ctx.restore();
}

export function drawBowlFrontGlass(ctx, state) {
  const { leftX, topY, boardPx } = state.grid;
  ctx.save();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(leftX, topY, boardPx, boardPx, 10);
  ctx.stroke();
  ctx.restore();
}
