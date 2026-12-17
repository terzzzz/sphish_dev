export const MANTIS_MAJOR = {
  category: 'Mantis',
  animal: 'Mantis',
  baseHp: 500,
  temperament: 'Forward-Cone Ambush Grapple',
  major: 'No calm phase. Vision is strictly its forward strike distance; holds any opponent in range for 8s of continuous medium bites, then lets go (12s CD).',
  majorDesc: 'No calm phase. Vision is strictly its forward strike distance; holds any opponent in range for 8s of continuous medium bites, then lets go (12s CD).',
  leak: 'Blind outside its forward strike cone; does not chase distant targets.',
  visionType: 'forward_strike_cone',
  visionRange: 45,
  visionHalfAngle: 0.62, // ~±35° forward cone
  strikeRange: 45,
  biteRange: 45,
  holdDuration: 8.0,
  holdTickDmg: 22,
  holdTickInterval: 1.0,
  biteDmg: 22,
  biteCd: 1.0,
  skillCd: 12.0
};
