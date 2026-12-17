import { CROCODILE_MAJOR } from './_base.js';

export default {
  ...CROCODILE_MAJOR,
  id: 'gharial',
  name: 'Gharial',
  img: 'card/animal/base/crocodile/img/Gharial.jpeg',
  defaultColor: '#4d7c0f',
  minor: 'Rotates its body after snapping to deal extra damage before letting go.',
  minorDesc: 'Rotates its body after snapping to deal extra damage before letting go.',
  speed: 30,
  turnRate: 1.1,
  radius: 24,
  deathRoll: {
    duration: 1.5,
    ticks: 3,
    tickDmg: 15,
    extraDmg: 45,
    spinRate: 10.0
  }
};
