 
// Toggle active packs here; later add 'expan01', 'expan02', etc.
export const ACTIVE_PACKS = ["base"];

export async function loadAllAnimals() {
  const list = [];
  for (const pack of ACTIVE_PACKS) {
    const mod = await import(`./animal/${pack}/index.js`);
    const key = Object.keys(mod)[0];
    if (Array.isArray(mod[key])) list.push(...mod[key]);
  }
  return list;
}
