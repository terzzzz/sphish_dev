// card/animal/base/hedgehog/Desert_Hedgehog.js
import { HEDGEHOG_MAJOR } from './_base.js';

export default {
  ...HEDGEHOG_MAJOR,
  id: 'desert_hedgehog',
  name: 'Desert Hedgehog',
  img: 'card/animal/base/hedgehog/img/Desert_Hedgehog.jpeg',
  defaultColor: '#a8a29e',
  minor: 'Immune to all poison damage.',
  minorDesc: 'Immune to all poison damage.',
  speed: 56,
  turnRate: 2.3,
  radius: 21,
  poisonImmune: true
};
