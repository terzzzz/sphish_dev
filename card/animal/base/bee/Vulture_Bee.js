// card/animal/base/bee/Vulture_Bee.js
import { BEE_MAJOR } from './_base.js';

export default {
  ...BEE_MAJOR,
  id: 'vulture_bee',
  name: 'Vulture Bee',
  img: 'card/animal/base/bee/img/Vulture_Bee.jpeg',
  defaultColor: '#92400e',
  minor: 'No low-HP sting ability, but every attack recovers the exact same amount of HP dealt.',
  minorDesc: 'No low-HP sting ability, but every attack recovers the exact same amount of HP dealt.',
  speed: 82,
  turnRate: 3.4,
  radius: 18,
  noLowHpSting: true,
  lifestealPct: 1.0
};
