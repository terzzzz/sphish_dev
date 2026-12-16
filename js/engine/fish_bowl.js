
export class FishBowl {
  constructor(cx, cy, radius) {
    this.cx = cx;
    this.cy = cy;
    this.R = radius;
    this.drainDuration = 60; // seconds until 0% water
    this.finaleDuration = 10; // extra seconds on dry floor
    this.elapsed = 0;
  }

  get progress() {
    return Math.min(1, this.elapsed / this.drainDuration);
  }

  get waterLevelY() {
    const topY = this.cy - this.R * 0.65;
    const bottomY = this.cy + this.R * 0.88;
    return topY + (bottomY - topY) * this.progress;
  }

  get isDry() {
    return this.elapsed >= this.drainDuration;
  }

  update(dt) {
    const maxTime = this.drainDuration + this.finaleDuration;
    this.elapsed = Math.min(maxTime, this.elapsed + dt);
  }

  constrain(s) {
    // Keep inside bowl circle
    const dx = s.x - this.cx;
    const dy = s.y - this.cy;
    const dist = Math.hypot(dx, dy);
    const maxDist = this.R - s.radius - 6;
    if (dist > maxDist && dist > 0) {
      const nx = dx / dist, ny = dy / dist;
      s.x = this.cx + nx * maxDist;
      s.y = this.cy + ny * maxDist;
      s.vx *= -0.7;
      s.vy *= -0.7;
    }
    // Keep below current water surface
    const minY = this.waterLevelY + s.radius * 0.6;
    if (s.y < minY) {
      s.y = minY;
      if (s.vy < 0) s.vy *= -0.4;
    }
  }

  draw(ctx) {
    ctx.save();
    // Clip to bowl interior for water
    ctx.beginPath();
    ctx.arc(this.cx, this.cy, this.R, 0, Math.PI * 2);
    ctx.clip();

    // Water fill
    const wy = this.waterLevelY;
    ctx.fillStyle = "rgba(56, 178, 240, 0.28)";
    ctx.fillRect(this.cx - this.R, wy, this.R * 2, this.R * 2);

    // Water surface line
    ctx.beginPath();
    ctx.moveTo(this.cx - this.R, wy);
    ctx.lineTo(this.cx + this.R, wy);
    ctx.strokeStyle = "rgba(180, 235, 255, 0.8)";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Bottom drain hole
    ctx.beginPath();
    ctx.ellipse(this.cx, this.cy + this.R * 0.92, 16, 5, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#1b2838";
    ctx.fill();
    ctx.restore();

    // Outer glass rim
    ctx.beginPath();
    ctx.arc(this.cx, this.cy, this.R, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(210, 240, 255, 0.85)";
    ctx.lineWidth = 5;
    ctx.stroke();
  }
}
