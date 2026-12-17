// card/animal/base/bee/_base.js
export const BEE_MAJOR = {
  category: 'Bee',
  animal: 'Bee',
  baseHp: 500,
  temperament: 'Orbiting Retaliator / Last-Stand Sting',
  major: 'Loops endlessly in a small circle with infinite horizontal forward vision (sweeping left/right as it turns). If attacked by a foe in sight, retaliates with a small melee sting and retreats (7s CD). At ≤15% HP while idle, flies to the first foe in sight, deals its exact remaining HP, and dies.',
  majorDesc: 'Loops endlessly in a small circle with infinite horizontal forward vision (sweeping left/right as it turns). If attacked by a foe in sight, retaliates with a small melee sting and retreats (7s CD). At ≤15% HP while idle, flies to the first foe in sight, deals its exact remaining HP, and dies.',
  visionType: 'horizontal_infinite',
  visionHalfHeight: 28,
  orbitRadius: 22,
  orbitAngularSpeed: 2.6,
  retaliateDmg: 24,
  retaliateCd: 7.0,
  retaliateRetreatDur: 0.75,
  lowHpThreshold: 0.15,
  lowHpRetreatDur: 0.85,
  biteRange: 26,
  biteDmg: 24,
  biteCd: 1.3
};
