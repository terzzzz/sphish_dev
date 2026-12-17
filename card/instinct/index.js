// card/instinct/index.js
export const INSTINCT_DB = [
  {
    id: 'natural',
    name: 'Natural (Species Instinct)',
    animal: null,
    temperament: 'Species Default',
    icon: '🧬',
    desc: 'Uses the innate instinct of the chosen animal species.',
    img: null
  },
  {
    id: 'mantis',
    name: 'Raptorial Ambush Hold',
    animal: 'Mantis',
    temperament: 'Forward-Cone Ambush Grapple',
    icon: '🌿',
    desc: 'No calm phase. Vision is strictly its forward strike distance; holds any opponent in range for 8s of continuous medium bites, then lets go (12s CD).',
    img: 'card/instinct/img/mantis.jpeg'
  },
  {
    id: 'crocodile',
    name: 'Short-Range Ambush',
    animal: 'Crocodile',
    temperament: 'Short-Range Ambush',
    icon: '🐊',
    desc: 'Takes 10% less damage. Moves very slowly and chases briefly inside a short forward + upward vision cone; snaps heavily when very near (25s CD).',
    img: 'card/instinct/img/crocodile.jpeg'
  },
  {
    id: 'deer',
    name: 'Alert Sprinter & Charge',
    animal: 'Deer',
    temperament: 'Avoidant / Counter-Charge',
    icon: '🦌',
    desc: '360° circular vision. Flees opposite a spotted opponent briefly (17s CD). Within 8s after taking damage, charges opposite the hit point for 5s (no stun/knockback; small antler dmg; fires once freed if held), then 8s CD.',
    img: 'card/instinct/img/deer.jpeg'
  },
  {
    id: 'hedgehog',
    name: 'Quill Fortress',
    animal: 'Hedgehog',
    temperament: 'Peaceful / Defensive',
    icon: '🦔',
    desc: 'Drifts peacefully and never chases. Curls into a spiked ball (+35% DR) when bumped or hit, dealing quill recoil + pushback.',
    img: 'card/instinct/img/hedgehog.jpeg'
  },
  {
    id: 'pufferfish',
    name: 'Ricochet Toxin Bounce',
    animal: 'Pufferfish',
    temperament: 'Reactive / Bumper (Poison)',
    icon: '🐡',
    desc: '360° circular vision. When hit, bounces off bowl walls or any Sphish 3 times then slows to a stop. Bounce hits poison opponents for 15% max HP over 10s (20s CD).',
    img: 'card/instinct/img/pufferfish.jpeg'
  },
  {
    id: 'bee',
    name: 'Busy Pollinator & Grudge',
    animal: 'Bee',
    temperament: 'Calm until Provoked',
    icon: '🐝',
    desc: 'Patrols peacefully (+20% speed near teammates). Never attacks first, but locks a permanent Grudge on attackers and deals a Final Sting on KO.',
    img: 'card/instinct/img/bee.jpeg'
  },
  {
    id: 'dog',
    name: 'Pack Instinct',
    animal: 'Dog',
    temperament: 'Social / Role-Based',
    icon: '🐺',
    desc: 'Sticks near teammates (+18% speed, -15% cooldown). Wild canines hunt nearby targets together; domestic breeds guard, evade, or herd gently.',
    img: 'card/instinct/img/dog.jpeg'
  },
  {
    id: 'snake',
    name: 'Coiled Warning',
    animal: 'Snake',
    temperament: 'Territorial / Venomous',
    icon: '🐍',
    desc: 'Slithers lazily in an S-wave without chasing across the tank. Strikes invaders inside personal space with Venom (DPS + slow) and backs off.',
    img: 'card/instinct/img/snake.jpeg'
  },
  {
    id: 'shark',
    name: 'Cruiser & Blood Frenzy',
    animal: 'Shark',
    temperament: 'Calm Cruiser → Wounded Hunter',
    icon: '🦈',
    desc: 'Cruises peacefully past healthy fish. Once any fish drops below 80% HP, enters Blood Frenzy (+35% speed & bonus bite dmg) on wounded targets.',
    img: 'card/instinct/img/shark.jpeg'
  },
  {
    id: 'ox',
    name: 'Calm Grazer & Stampede',
    animal: 'Ox',
    temperament: 'Calm until Lined Up / Provoked',
    icon: '🐂',
    desc: 'Grazes calmly with sturdy knockback resistance. If a foe lingers ahead or provokes it, charges up for a +45% Stampede Gore pushback.',
    img: 'card/instinct/img/ox.jpeg'
  }
];
