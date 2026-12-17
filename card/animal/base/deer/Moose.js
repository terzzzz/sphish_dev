import { DEER_MAJOR } from './_base.js';

export default {
  ...DEER_MAJOR,
  id: 'moose',
  name: 'Moose',
  img: 'card/animal/base/deer/img/Moose.jpeg',
  defaultColor: '#57534e',
  minor: 'Each time it takes damage, instead of retreating, has a 50% chance to charge the nearest opponent in vision and push it away a short distance.',
  minorDesc: 'Each time it takes damage, instead of retreating, has a 50% chance to charge the nearest opponent in vision and push it away a short distance.',
  speed: 72,
  turnRate: 2.2,
  radius: 30,
  biteRange: 42,
  biteDmg: 36,
  biteCd: 1.6,
  kbMult: 0.75,
  hitChargeMode: 'retaliate_nearest',
  retaliateChargeChance: 0.50,
  retaliatePushForce: 110,
  retaliatePushDist: 60,
  hitChargeCd: 0 // Set to 8.0 if rapid weapons (e.g., Twin Cleavers) shouldn't re-roll every hit
};
