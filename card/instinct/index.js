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
    name: "Stalker's Patience",
    animal: 'Mantis',
    temperament: 'Conditional Predator',
    icon: '🌿',
    desc: 'Calm for the first 50% of drain time without attacking; once hungry, stalks nearest target and lunges with front-cone snaps.',
    img: 'card/instinct/img/mantis.jpeg'
  },
  {
    id: 'crocodile',
    name: 'Still Ambush',
    animal: 'Crocodile',
    temperament: 'Patient Ambush',
    icon: '🐊',
    desc: 'Floats calmly with armored scales (+18–20% DR). Never chases; slowly turns toward nearby fish and snaps only when prey enters front cone.',
    img: 'card/instinct/img/crocodile.jpeg'
  },
  {
    id: 'deer',
    name: 'Skittish Sprinter',
    animal: 'Deer',
    temperament: 'Peaceful / Avoidant',
    icon: '🦌',
    desc: 'Never initiates attacks. Grazes peacefully and sprints away (+55% speed + side-hops) when foes approach; only kicks if cornered.',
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
    name: 'Inflate & Bounce',
    animal: 'Pufferfish',
    temperament: 'Peaceful / Bumper',
    icon: '🐡',
    desc: 'Drifts peacefully without chasing. Swells to 1.48x size when bumped or hit, bouncing nearby foes away and reflecting 35% melee dmg.',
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
