// card/animal/base/bee/Japanese_Honeybee.js
import { BEE_MAJOR } from './_base.js';

export default {
  ...BEE_MAJOR,
  id: 'japanese_honeybee',
  name: 'Japanese Honeybee',
  img: 'card/animal/base/bee/img/Japanese_Honeybee.jpeg',
  defaultColor: '#eab308',
  minor: 'Carries a medium aura where teammates count down cooldowns 20% faster (non-stacking).',
  minorDesc: 'Carries a medium aura where teammates count down cooldowns 20% faster (non-stacking).',
  speed: 84,
  turnRate: 3.5,
  radius: 18,
  auraRange: 135,
  teammateCdRate: 1.20
};
