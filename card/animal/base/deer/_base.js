export const DEER_MAJOR = {
  category: 'Deer',
  animal: 'Deer',
  baseHp: 500,
  temperament: 'Avoidant / Counter-Charge',
  major: '360° circular vision. Flees opposite a spotted opponent for a short distance (17s CD). Within 8s after taking damage, charges opposite the hit point for 5s (cannot be stunned or knocked back; takes damage; deals small antler dmg on hit; fires once freed if held), then 8s CD.',
  majorDesc: '360° circular vision. Flees opposite a spotted opponent for a short distance (17s CD). Within 8s after taking damage, charges opposite the hit point for 5s (cannot be stunned or knocked back; takes damage; deals small antler dmg on hit; fires once freed if held), then 8s CD.',
  leak: 'Still takes full damage during unstoppable charge.',
  visionType: 'circle',
  visionRange: 135,
  visionHalfAngle: Math.PI, // 360° circle
  sightEscapeDist: 110,
  sightEscapeSpeedMult: 1.45,
  sightEscapeCd: 17.0,
  hitChargeMode: 'flee_opposite',
  hitChargeWindow: 8.0,
  hitChargeDuration: 5.0,
  hitChargeSpeedMult: 1.55,
  hitChargeUnstoppable: true,
  hitChargeDmg: 16,
  hitChargeCd: 8.0,
  skillCd: 8.0
};
