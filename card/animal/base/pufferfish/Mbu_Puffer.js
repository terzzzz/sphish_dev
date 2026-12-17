// card/animal/base/pufferfish/Mbu_Puffer.js
import { PUFFERFISH_MAJOR } from './_base.js';

export default {
  ...PUFFERFISH_MAJOR,
  id: 'mbu_puffer',
  name: 'Mbu Puffer',
  img: 'card/animal/base/pufferfish/img/Mbu_Puffer.jpeg',
  defaultColor: '#a16207',
  minor: 'Reduces all damage taken by 20%.',
  minorDesc: 'Reduces all damage taken by 20%.',
  speed: 54,
  turnRate: 2.0,
  radius: 26,
  biteRange: 36,
  biteDmg: 28,
  biteCd: 1.7,
  dr: 0.20
};
