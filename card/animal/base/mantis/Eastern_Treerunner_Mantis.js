import { MANTIS_MAJOR } from './_base.js';

export default {
  ...MANTIS_MAJOR,
  id: 'mantis_eastern_treerunner',
  name: 'Eastern Treerunner Mantis',
  img: 'card/animal/base/mantis/img/Eastern_Treerunner_Mantis.jpeg',
  defaultColor: '#8c6239',
  minor: '+20% longer forward strike range (54px vision & grab reach).',
  minorDesc: '+20% longer forward strike range (54px vision & grab reach).',
  speed: 74,
  turnRate: 2.5,
  radius: 25,
  strikeRange: 54, // 45px * 1.20
  biteRange: 54,
  visionRange: 54, // Vision matches forward strike distance
  kbMult: 1.15
};
