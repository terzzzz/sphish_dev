 
import { loadAllAnimals } from "../card/manifest.js";
import { FishBowl } from "./engine/fish_bowl.js";
import { SphishRenderer, DEFAULT_SPHERE_RADII } from "./engine/renderer.js";

const canvas = document.getElementById("tank");
const ctx = canvas.getContext("2d");
const statusEl = document.getElementById("status");

const bowl = new FishBowl(canvas.width / 2, canvas.height / 2, 230);
const renderer = new SphishRenderer();
const sphishes = [];

async function init() {
  const animals = await loadAllAnimals();
  animals.forEach((species, idx) => {
    sphishes.push({
      species,
      x: bowl.cx + (idx === 0 ? -70 : 70),
      y: bowl.cy + 20,
      vx: idx === 0 ? 35 : -42,
      vy: 15,
      radius: species.stats?.radius || 36,
      paintColor: species.defaultColor,
      shapeRadii: DEFAULT_SPHERE_RADII,
      shapeKey: "sphere"
    });
  });
  requestAnimationFrame(loop);
}

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  bowl.update(dt);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  bowl.draw(ctx);

  for (const s of sphishes) {
    if (s.species.onTick) s.species.onTick(s, bowl, dt);
    const speedFactor = bowl.isDry ? 0.2 : 1.0;
    s.x += s.vx * speedFactor * dt;
    s.y += s.vy * speedFactor * dt;
    bowl.constrain(s);
    renderer.drawSphish(ctx, s);
  }

  const left = Math.max(0, bowl.drainDuration + bowl.finaleDuration - bowl.elapsed);
  statusEl.textContent = bowl.isDry
    ? `DRY FINALE: ${left.toFixed(1)}s`
    : `Draining... ${(100 - bowl.progress * 100).toFixed(0)}% water`;

  requestAnimationFrame(loop);
}

init();
