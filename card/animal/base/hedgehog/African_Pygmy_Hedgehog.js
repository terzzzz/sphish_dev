// card/animal/base/hedgehog/African_Pygmy_Hedgehog.js
import { HEDGEHOG_MAJOR } from './_base.js';

export default {
  ...HEDGEHOG_MAJOR,
  id: 'african_pygmy_hedgehog',
  name: 'African Pygmy Hedgehog',
  img: 'card/animal/base/hedgehog/img/African_Pygmy_Hedgehog.jpeg',
  defaultColor: '#78716c',
  minor: 'Active patrol cooldown reduced from 22s to 18s.',
  minorDesc: 'Active patrol cooldown reduced from 22s to 18s.',
  speed: 62,
  turnRate: 2.6,
  radius: 19,
  patrolCd: 18.0
};
