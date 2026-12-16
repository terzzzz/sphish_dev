import { ATTACK_DB } from './weapon/index.js';
import { DEFENSE_DB } from './shield/index.js';
import { INSTINCT_DB } from './instinct/index.js';

// Toggle active packs here; later add 'expan01', 'expan02', etc.
export const ACTIVE_PACKS = ["base"];

export { ATTACK_DB, DEFENSE_DB, INSTINCT_DB };

export async function loadAllAnimals() {
  const list = [];
  for (const pack of ACTIVE_PACKS) {
    const mod = await import(`./animal/${pack}/index.js`);
    const key = Object.keys(mod)[0];
    if (Array.isArray(mod[key])) list.push(...mod[key]);
  }
  return list;
}
