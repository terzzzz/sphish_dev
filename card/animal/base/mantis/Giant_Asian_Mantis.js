import { MANTIS_MAJOR } from './_base.js';

export default {
  ...MANTIS_MAJOR,
  id: 'mantis_giant_asian',
  name: 'Giant Asian Mantis',
  img: 'card/animal/base/mantis/img/Giant_Asian_Mantis.jpeg',
  defaultColor: '#63b84b',
  minor: 'Bite hold lasts +30% longer (10.4s continuous hold before release).',
  minorDesc: 'Bite hold lasts +30% longer (10.4s continuous hold before release).',
  speed: 58,
  turnRate: 1.8,
  radius: 28,
  holdDuration: 10.4 // 8.0s * 1.30
};
