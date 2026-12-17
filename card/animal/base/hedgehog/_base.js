// card/animal/base/hedgehog/_base.js
export const HEDGEHOG_MAJOR = {
  category: 'Hedgehog',
  animal: 'Hedgehog',
  baseHp: 500,
  temperament: 'Omnivore / Patrol-Poke & Directional Quills',
  major: 'Every 22s, patrols forward 3s then backward; if an opponent is spotted, moves in for a small melee hit, walks away briefly, and stops. Melee hits to its up/down/back side (not face-on) deal 47 LP + short pushback (10s CD).',
  majorDesc: 'Every 22s, patrols forward 3s then backward; if an opponent is spotted, moves in for a small melee hit, walks away briefly, and stops. Melee hits to its up/down/back side (not face-on) deal 47 LP + short pushback (10s CD).',
  visionType: 'circle',
  visionRange: 120,
  patrolCd: 22.0,
  patrolLegDur: 3.0,
  patrolRetreatDur: 0.9,
  patrolAttackDmg: 24,
  biteRange: 30,
  biteDmg: 24,
  biteCd: 1.5,
  quillDmg: 47,
  quillKb: 115,
  quillCd: 10.0,
  quillTrigger: 'melee_non_front',
  frontSafeHalfAngle: Math.PI / 4 // ±45° face-on safe; up/down/back trigger quills
};
