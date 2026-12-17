// card/animal/base/hedgehog/Brandts_Hedgehog.js
import { HEDGEHOG_MAJOR } from './_base.js';

export default {
  ...HEDGEHOG_MAJOR,
  id: 'brandts_hedgehog',
  name: "Brandt's Hedgehog",
  img: 'card/animal/base/hedgehog/img/Brandts_Hedgehog.jpeg',
  defaultColor: '#57534e',
  minor: 'Proximity quills: any opponent within short distance on its up/down/back side loses 47 LP + short pushback (10s CD).',
  minorDesc: 'Proximity quills: any opponent within short distance on its up/down/back side loses 47 LP + short pushback (10s CD).',
  speed: 52,
  turnRate: 2.2,
  radius: 22,
  quillTrigger: 'proximity_non_front',
  proxDefRange: 32
};
