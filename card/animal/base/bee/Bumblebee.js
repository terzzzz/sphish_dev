// card/animal/base/bee/Bumblebee.js
import { BEE_MAJOR } from './_base.js';

export default {
  ...BEE_MAJOR,
  id: 'bumblebee',
  name: 'Bumblebee',
  img: 'card/animal/base/bee/img/Bumblebee.jpeg',
  defaultColor: '#f59e0b',
  minor: 'Survives its ≤15% HP sting, flies back a short distance, and can sting again after a 5s cooldown.',
  minorDesc: 'Survives its ≤15% HP sting, flies back a short distance, and can sting again after a 5s cooldown.',
  speed: 74,
  turnRate: 3.0,
  radius: 20,
  survivesLowHpSting: true,
  lowHpStingCd: 5.0
};
