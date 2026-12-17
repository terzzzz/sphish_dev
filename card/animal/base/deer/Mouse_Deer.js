import { DEER_MAJOR } from './_base.js';

export default {
  ...DEER_MAJOR,
  id: 'mouse_deer',
  name: 'Mouse-Deer',
  img: 'card/animal/base/deer/img/Mouse_Deer.jpeg',
  defaultColor: '#92400e',
  minor: 'Charging deals no damage, but grants a 10% chance to evade any form of attack.',
  minorDesc: 'Charging deals no damage, but grants a 10% chance to evade any form of attack.',
  speed: 106,
  turnRate: 4.0,
  radius: 16,
  biteRange: 26,
  biteDmg: 18,
  biteCd: 1.7,
  kbMult: 1.5,
  hitChargeDmg: 0,
  evadeChance: 0.10,
  evadeScope: 'always' // Change to 'charging_only' if evasion should apply only mid-charge
};
