// card/animal/base/pufferfish/Japanese_Pufferfish.js
import { PUFFERFISH_MAJOR } from './_base.js';

export default {
  ...PUFFERFISH_MAJOR,
  id: 'japanese_pufferfish',
  name: 'Japanese Pufferfish',
  img: 'card/animal/base/pufferfish/img/Japanese_Pufferfish.jpeg',
  defaultColor: '#eab308',
  minor: 'Poison upgraded to 22% of target max HP over 15.0s.',
  minorDesc: 'Poison upgraded to 22% of target max HP over 15.0s.',
  speed: 60,
  turnRate: 2.4,
  radius: 21,
  biteRange: 30,
  biteDmg: 22,
  biteCd: 1.7,
  poisonMaxHpPct: 0.22,
  poisonDur: 15.0
};
