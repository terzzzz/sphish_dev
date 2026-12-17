// card/animal/base/pufferfish/Porcupinefish.js
import { PUFFERFISH_MAJOR } from './_base.js';

export default {
  ...PUFFERFISH_MAJOR,
  id: 'porcupinefish',
  name: 'Porcupinefish',
  img: 'card/animal/base/pufferfish/img/Porcupinefish.jpeg',
  defaultColor: '#ca8a04',
  minor: 'Knocks opponent away a short distance on bounce hit.',
  minorDesc: 'Knocks opponent away a short distance on bounce hit.',
  speed: 58,
  turnRate: 2.3,
  radius: 22,
  biteRange: 32,
  biteDmg: 24,
  biteCd: 1.7,
  bounceKnockback: 155
};
