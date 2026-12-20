// File: js/stage_solutions.js
// Summary: Verified deterministic solutions for Stages 1–60 of Animals vs. Tycoons
//          under Option B Phase Caps + Progressive Same-Animal HP Penalty:
//          - Squad Cap by Phase: 7 (Stages 1–30), 8 (Stages 31–50), 9 (Stages 51–100)
//          - Max 4 distinct species
//          - Per-animal family cap removed! 0–2 of an animal = 0% HP penalty (100% HP);
//            3, 4, 5... of the same animal = -50%, -75%, -87.5%... HP penalty (HP * 0.5^(count - 2)).
//          - Bee CD = 7s, Bee flight speed = 1.505 (-30%), 12 HP Chameleons, +50% Enemy HP in Advanced Mode.

(function () {
  'use strict';

  const RULES = {
    beeCooldownSec: 7,
    beeSwarmSpeed: 1.505,
    maxSpecies: 4,
    phaseSquadCaps: {
      stages1to30: 7,
      stages31to50: 8,
      stages51to100: 9
    },
    perAnimalHardCap: null,
    sameAnimalHpPenalty: '0% for 0–2; 50%, 75%, 87.5%... (1 - 0.5^(count - 2)) for 3, 4, 5...',
    chameleonHp: 12,
    advancedEnemyHpMult: 1.5
  };

  const FIXED_SQUADS = {
    basic: {
      mode: 'basic',
      label: 'Basic Phase-1 Squad (7 Common)',
      species: ['common_bee', 'common_hedgehog', 'common_chameleon', 'common_mantis'],
      animalsUsed: 7,
      placement: [{ id: 'common_bee', r: 1, c: 0 }, { id: 'common_bee', r: 2, c: 0 }, { id: 'common_bee', r: 0, c: 0 }, { id: 'common_hedgehog', r: 1, c: 6 }, { id: 'common_chameleon', r: 1, c: 5 }, { id: 'common_mantis', r: 3, c: 7 }, { id: 'common_mantis', r: 4, c: 4 }],
      phase2Label: 'Basic Phase-2 Squad (8 Common)',
      phase2Species: ['common_bee', 'common_chameleon', 'common_hedgehog', 'common_mantis'],
      phase2Placement: [{ id: 'common_bee', r: 1, c: 0 }, { id: 'common_bee', r: 2, c: 0 }, { id: 'common_bee', r: 3, c: 0 }, { id: 'common_chameleon', r: 1, c: 3 }, { id: 'common_chameleon', r: 3, c: 3 }, { id: 'common_hedgehog', r: 0, c: 6 }, { id: 'common_mantis', r: 4, c: 7 }, { id: 'common_hedgehog', r: 2, c: 7 }]
    },
    advanced: {
      mode: 'advanced',
      label: 'Advanced (+50% HP) Phase-1 Squad (7 animals)',
      species: ['japanese_bee', 'mellers_chameleon', 'orchid_mantis'],
      animalsUsed: 7,
      placement: [{ id: 'japanese_bee', r: 1, c: 0 }, { id: 'japanese_bee', r: 4, c: 0 }, { id: 'japanese_bee', r: 3, c: 0 }, { id: 'mellers_chameleon', r: 1, c: 1 }, { id: 'mellers_chameleon', r: 3, c: 2 }, { id: 'orchid_mantis', r: 0, c: 6 }, { id: 'orchid_mantis', r: 4, c: 7 }],
      phase2Label: 'Advanced (+50% HP) Phase-2 Squad (8 animals)',
      phase2Species: ['japanese_bee', 'greater_moonrat', 'mellers_chameleon', 'orchid_mantis'],
      phase2Placement: [{ id: 'japanese_bee', r: 1, c: 0 }, { id: 'japanese_bee', r: 2, c: 0 }, { id: 'japanese_bee', r: 4, c: 0 }, { id: 'greater_moonrat', r: 1, c: 3 }, { id: 'mellers_chameleon', r: 3, c: 3 }, { id: 'orchid_mantis', r: 0, c: 3 }, { id: 'orchid_mantis', r: 4, c: 4 }, { id: 'greater_moonrat', r: 2, c: 5 }]
    }
  };

  const STAGES = {
    1: {
      stage: 1,
      allowedAnimals: 7,
      enemies: 3,
      enemyTypes: 'surveyor',
      basic: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        clearSec: 13.4
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 3,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 16.1
      }
    },
    2: {
      stage: 2,
      allowedAnimals: 7,
      enemies: 3,
      enemyTypes: 'surveyor',
      basic: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        clearSec: 16.9
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 3,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 16.1
      }
    },
    3: {
      stage: 3,
      allowedAnimals: 7,
      enemies: 4,
      enemyTypes: 'surveyor',
      basic: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        clearSec: 17.3
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 3,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 10.2
      }
    },
    4: {
      stage: 4,
      allowedAnimals: 7,
      enemies: 4,
      enemyTypes: 'surveyor, contractor',
      basic: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        clearSec: 12.5
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 3,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 29.5
      }
    },
    5: {
      stage: 5,
      allowedAnimals: 7,
      enemies: 4,
      enemyTypes: 'dumper, surveyor',
      basic: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        clearSec: 16.6
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 3,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 29.5
      }
    },
    6: {
      stage: 6,
      allowedAnimals: 7,
      enemies: 4,
      enemyTypes: 'sprayer, surveyor',
      basic: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        clearSec: 18.8
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 3,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 22.5
      }
    },
    7: {
      stage: 7,
      allowedAnimals: 7,
      enemies: 5,
      enemyTypes: 'surveyor, dumper, contractor',
      basic: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        clearSec: 28.5
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 3,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 22.4
      }
    },
    8: {
      stage: 8,
      allowedAnimals: 7,
      enemies: 5,
      enemyTypes: 'contractor, surveyor',
      basic: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        clearSec: 21.6
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 3,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 22.6
      }
    },
    9: {
      stage: 9,
      allowedAnimals: 7,
      enemies: 5,
      enemyTypes: 'dumper, sprayer',
      basic: {
        verified: true,
        usesFixedSquad: false,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        clearSec: 25.2,
        customPlacement: [{ id: 'common_bee', r: 1, c: 0 }, { id: 'common_bee', r: 2, c: 0 }, { id: 'common_bee', r: 0, c: 0 }, { id: 'common_hedgehog', r: 1, c: 6 }, { id: 'common_chameleon', r: 1, c: 5 }, { id: 'common_mantis', r: 2, c: 4 }, { id: 'common_mantis', r: 4, c: 4 }]
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 3,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 22.6
      }
    },
    10: {
      stage: 10,
      allowedAnimals: 7,
      enemies: 5,
      enemyTypes: 'surveyor, boss, sprayer, contractor',
      basic: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        clearSec: 25.1
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 3,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 32.7
      }
    },
    11: {
      stage: 11,
      allowedAnimals: 7,
      enemies: 6,
      enemyTypes: 'surveyor, contractor, sprayer',
      basic: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        clearSec: 31.0
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 3,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 30.0
      }
    },
    12: {
      stage: 12,
      allowedAnimals: 7,
      enemies: 6,
      enemyTypes: 'contractor, sprayer',
      basic: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        clearSec: 25.1
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 3,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 22.9
      }
    },
    13: {
      stage: 13,
      allowedAnimals: 7,
      enemies: 6,
      enemyTypes: 'surveyor, dumper, sprayer',
      basic: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        clearSec: 25.6
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 3,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 30.7
      }
    },
    14: {
      stage: 14,
      allowedAnimals: 7,
      enemies: 7,
      enemyTypes: 'contractor, sprayer',
      basic: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        clearSec: 31.5
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 3,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 29.9
      }
    },
    15: {
      stage: 15,
      allowedAnimals: 7,
      enemies: 7,
      enemyTypes: 'dumper, sprayer',
      basic: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        clearSec: 31.5
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 3,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 29.9
      }
    },
    16: {
      stage: 16,
      allowedAnimals: 7,
      enemies: 7,
      enemyTypes: 'dumper, contractor, sprayer',
      basic: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        clearSec: 24.4
      },
      advanced: {
        verified: true,
        usesFixedSquad: false,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 3,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 29.8,
        customPlacement: [{ id: 'japanese_bee', r: 1, c: 0 }, { id: 'japanese_bee', r: 4, c: 0 }, { id: 'japanese_bee', r: 3, c: 0 }, { id: 'mellers_chameleon', r: 1, c: 7 }, { id: 'mellers_chameleon', r: 3, c: 2 }, { id: 'orchid_mantis', r: 0, c: 6 }, { id: 'orchid_mantis', r: 3, c: 7 }]
      }
    },
    17: {
      stage: 17,
      allowedAnimals: 7,
      enemies: 7,
      enemyTypes: 'surveyor, dumper, contractor, sprayer',
      basic: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        clearSec: 30.7
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 3,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 30.3
      }
    },
    18: {
      stage: 18,
      allowedAnimals: 7,
      enemies: 8,
      enemyTypes: 'surveyor, dumper, contractor, sprayer',
      basic: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        clearSec: 30.0
      },
      advanced: {
        verified: true,
        usesFixedSquad: false,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 3,
        allowedAnimals: 7,
        hpPenalty: 'Beex4(-75%HP)',
        enemyHpMult: 1.5,
        clearSec: 31.1,
        customPlacement: [{ id: 'japanese_bee', r: 1, c: 0 }, { id: 'japanese_bee', r: 0, c: 0 }, { id: 'japanese_bee', r: 3, c: 0 }, { id: 'orchid_mantis', r: 1, c: 1 }, { id: 'mellers_chameleon', r: 3, c: 2 }, { id: 'mellers_chameleon', r: 0, c: 6 }, { id: 'japanese_bee', r: 4, c: 0 }]
      }
    },
    19: {
      stage: 19,
      allowedAnimals: 7,
      enemies: 8,
      enemyTypes: 'surveyor, contractor, sprayer',
      basic: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        clearSec: 19.7
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 3,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 30.2
      }
    },
    20: {
      stage: 20,
      allowedAnimals: 7,
      enemies: 8,
      enemyTypes: 'surveyor, dumper, contractor, sprayer, boss',
      basic: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        clearSec: 29.7
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 3,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 36.7
      }
    },
    21: {
      stage: 21,
      allowedAnimals: 7,
      enemies: 8,
      enemyTypes: 'surveyor, contractor, sprayer',
      basic: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        clearSec: 32.3
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 3,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 37.0
      }
    },
    22: {
      stage: 22,
      allowedAnimals: 7,
      enemies: 9,
      enemyTypes: 'dumper, contractor, sprayer',
      basic: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        clearSec: 36.9
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 3,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 36.2
      }
    },
    23: {
      stage: 23,
      allowedAnimals: 7,
      enemies: 9,
      enemyTypes: 'dumper, contractor, sprayer',
      basic: {
        verified: true,
        usesFixedSquad: false,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 3,
        allowedAnimals: 7,
        hpPenalty: 'Beex4(-75%HP)',
        clearSec: 30.8,
        customPlacement: [{ id: 'common_bee', r: 3, c: 0 }, { id: 'common_bee', r: 2, c: 0 }, { id: 'common_bee', r: 0, c: 0 }, { id: 'common_hedgehog', r: 1, c: 5 }, { id: 'common_chameleon', r: 2, c: 4 }, { id: 'common_hedgehog', r: 3, c: 7 }, { id: 'common_bee', r: 4, c: 0 }]
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 3,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 36.4
      }
    },
    24: {
      stage: 24,
      allowedAnimals: 7,
      enemies: 9,
      enemyTypes: 'surveyor, dumper, contractor, sprayer',
      basic: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        clearSec: 36.2
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 3,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 36.1
      }
    },
    25: {
      stage: 25,
      allowedAnimals: 7,
      enemies: 10,
      enemyTypes: 'surveyor, dumper, contractor, sprayer, boss',
      basic: {
        verified: true,
        usesFixedSquad: false,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        hpPenalty: '0%',
        clearSec: 43.6,
        customPlacement: [{ id: 'common_bee', r: 1, c: 0 }, { id: 'common_bee', r: 2, c: 0 }, { id: 'common_hedgehog', r: 0, c: 1 }, { id: 'common_hedgehog', r: 2, c: 6 }, { id: 'common_chameleon', r: 1, c: 5 }, { id: 'common_mantis', r: 3, c: 4 }, { id: 'common_mantis', r: 2, c: 7 }]
      },
      advanced: {
        verified: true,
        usesFixedSquad: false,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 3,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 37.3,
        customPlacement: [{ id: 'japanese_bee', r: 1, c: 0 }, { id: 'japanese_bee', r: 4, c: 0 }, { id: 'japanese_bee', r: 3, c: 0 }, { id: 'mellers_chameleon', r: 1, c: 1 }, { id: 'mellers_chameleon', r: 3, c: 2 }, { id: 'orchid_mantis', r: 0, c: 6 }, { id: 'orchid_mantis', r: 0, c: 1 }]
      }
    },
    26: {
      stage: 26,
      allowedAnimals: 7,
      enemies: 10,
      enemyTypes: 'surveyor, dumper, contractor, boss, sprayer',
      basic: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        clearSec: 36.4
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 3,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 30.8
      }
    },
    27: {
      stage: 27,
      allowedAnimals: 7,
      enemies: 10,
      enemyTypes: 'surveyor, dumper, contractor, sprayer',
      basic: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        clearSec: 38.6
      },
      advanced: {
        verified: true,
        usesFixedSquad: false,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 3,
        allowedAnimals: 7,
        hpPenalty: 'Beex4(-75%HP)',
        enemyHpMult: 1.5,
        clearSec: 36.9,
        customPlacement: [{ id: 'japanese_bee', r: 1, c: 0 }, { id: 'japanese_bee', r: 4, c: 0 }, { id: 'japanese_bee', r: 3, c: 0 }, { id: 'orchid_mantis', r: 1, c: 5 }, { id: 'mellers_chameleon', r: 0, c: 6 }, { id: 'japanese_bee', r: 0, c: 0 }, { id: 'orchid_mantis', r: 4, c: 7 }]
      }
    },
    28: {
      stage: 28,
      allowedAnimals: 7,
      enemies: 10,
      enemyTypes: 'surveyor, contractor',
      basic: {
        verified: true,
        usesFixedSquad: false,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        hpPenalty: '0%',
        clearSec: 38.3,
        customPlacement: [{ id: 'common_bee', r: 1, c: 0 }, { id: 'common_hedgehog', r: 2, c: 6 }, { id: 'common_bee', r: 4, c: 0 }, { id: 'common_hedgehog', r: 1, c: 6 }, { id: 'common_chameleon', r: 1, c: 5 }, { id: 'common_mantis', r: 3, c: 7 }, { id: 'common_mantis', r: 4, c: 4 }]
      },
      advanced: {
        verified: true,
        usesFixedSquad: false,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 3,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 30.7,
        customPlacement: [{ id: 'japanese_bee', r: 1, c: 0 }, { id: 'japanese_bee', r: 4, c: 0 }, { id: 'japanese_bee', r: 3, c: 0 }, { id: 'mellers_chameleon', r: 1, c: 3 }, { id: 'mellers_chameleon', r: 3, c: 2 }, { id: 'orchid_mantis', r: 0, c: 5 }, { id: 'orchid_mantis', r: 4, c: 7 }]
      }
    },
    29: {
      stage: 29,
      allowedAnimals: 7,
      enemies: 11,
      enemyTypes: 'dumper, contractor, sprayer',
      basic: {
        verified: true,
        usesFixedSquad: false,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        clearSec: 38.8,
        customPlacement: [{ id: 'common_bee', r: 1, c: 0 }, { id: 'common_bee', r: 2, c: 0 }, { id: 'common_bee', r: 0, c: 0 }, { id: 'common_hedgehog', r: 1, c: 6 }, { id: 'common_chameleon', r: 3, c: 3 }, { id: 'common_mantis', r: 3, c: 6 }, { id: 'common_mantis', r: 4, c: 4 }]
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 3,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 37.6
      }
    },
    30: {
      stage: 30,
      allowedAnimals: 7,
      enemies: 11,
      enemyTypes: 'surveyor, dumper, contractor, sprayer, boss',
      basic: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        clearSec: 43.6
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 7,
        speciesUsed: 3,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 50.3
      }
    },
    31: {
      stage: 31,
      allowedAnimals: 8,
      enemies: 11,
      enemyTypes: 'dumper, contractor, sprayer',
      basic: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 8,
        speciesUsed: 4,
        allowedAnimals: 8,
        hpPenalty: 'Beex3(-50%HP)',
        clearSec: 35.5
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 8,
        speciesUsed: 4,
        allowedAnimals: 8,
        hpPenalty: 'Beex3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 36.2
      }
    },
    32: {
      stage: 32,
      allowedAnimals: 8,
      enemies: 11,
      enemyTypes: 'surveyor, dumper, sprayer, boss',
      basic: {
        verified: true,
        usesFixedSquad: false,
        samePhasePile: true,
        animalsUsed: 8,
        speciesUsed: 4,
        allowedAnimals: 8,
        hpPenalty: 'Beex3(-50%HP)',
        clearSec: 43.8,
        customPlacement: [{ id: 'common_bee', r: 1, c: 0 }, { id: 'common_bee', r: 2, c: 0 }, { id: 'common_bee', r: 3, c: 0 }, { id: 'common_chameleon', r: 1, c: 3 }, { id: 'common_chameleon', r: 3, c: 3 }, { id: 'common_hedgehog', r: 1, c: 6 }, { id: 'common_mantis', r: 4, c: 6 }, { id: 'common_hedgehog', r: 2, c: 7 }]
      },
      advanced: {
        verified: true,
        usesFixedSquad: false,
        samePhasePile: true,
        animalsUsed: 8,
        speciesUsed: 4,
        allowedAnimals: 8,
        hpPenalty: 'Beex3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 44.0,
        customPlacement: [{ id: 'japanese_bee', r: 1, c: 0 }, { id: 'japanese_bee', r: 3, c: 0 }, { id: 'japanese_bee', r: 2, c: 0 }, { id: 'greater_moonrat', r: 1, c: 3 }, { id: 'mellers_chameleon', r: 3, c: 3 }, { id: 'orchid_mantis', r: 0, c: 3 }, { id: 'orchid_mantis', r: 4, c: 6 }, { id: 'greater_moonrat', r: 2, c: 5 }]
      }
    },
    33: {
      stage: 33,
      allowedAnimals: 8,
      enemies: 12,
      enemyTypes: 'dumper, contractor, sprayer, boss',
      basic: {
        verified: true,
        usesFixedSquad: false,
        samePhasePile: false,
        animalsUsed: 8,
        speciesUsed: 4,
        allowedAnimals: 8,
        hpPenalty: 'Beex3(-50%HP)',
        clearSec: 43.1,
        customPlacement: [{ id: 'common_bee', r: 0, c: 0 }, { id: 'common_ox', r: 3, c: 1 }, { id: 'common_bee', r: 3, c: 0 }, { id: 'common_bee', r: 4, c: 0 }, { id: 'common_chameleon', r: 2, c: 7 }, { id: 'common_chameleon', r: 4, c: 3 }, { id: 'common_mantis', r: 1, c: 5 }, { id: 'common_mantis', r: 4, c: 5 }]
      },
      advanced: {
        verified: true,
        usesFixedSquad: false,
        samePhasePile: true,
        animalsUsed: 8,
        speciesUsed: 3,
        allowedAnimals: 8,
        hpPenalty: 'Beex3(-50%HP),Mantisx3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 36.4,
        customPlacement: [{ id: 'japanese_bee', r: 0, c: 0 }, { id: 'japanese_bee', r: 2, c: 0 }, { id: 'japanese_bee', r: 4, c: 0 }, { id: 'orchid_mantis', r: 1, c: 3 }, { id: 'greater_moonrat', r: 4, c: 5 }, { id: 'orchid_mantis', r: 0, c: 3 }, { id: 'orchid_mantis', r: 4, c: 4 }, { id: 'greater_moonrat', r: 2, c: 5 }]
      }
    },
    34: {
      stage: 34,
      allowedAnimals: 8,
      enemies: 12,
      enemyTypes: 'surveyor, dumper, contractor, sprayer, boss',
      basic: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 8,
        speciesUsed: 4,
        allowedAnimals: 8,
        hpPenalty: 'Beex3(-50%HP)',
        clearSec: 44.1
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 8,
        speciesUsed: 4,
        allowedAnimals: 8,
        hpPenalty: 'Beex3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 50.0
      }
    },
    35: {
      stage: 35,
      allowedAnimals: 8,
      enemies: 12,
      enemyTypes: 'surveyor, contractor, sprayer, boss',
      basic: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 8,
        speciesUsed: 4,
        allowedAnimals: 8,
        hpPenalty: 'Beex3(-50%HP)',
        clearSec: 50.3
      },
      advanced: {
        verified: true,
        usesFixedSquad: false,
        samePhasePile: true,
        animalsUsed: 8,
        speciesUsed: 4,
        allowedAnimals: 8,
        hpPenalty: 'Beex3(-50%HP),Hedgehogx3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 39.5,
        customPlacement: [{ id: 'japanese_bee', r: 1, c: 0 }, { id: 'japanese_bee', r: 2, c: 0 }, { id: 'japanese_bee', r: 4, c: 0 }, { id: 'greater_moonrat', r: 1, c: 3 }, { id: 'mellers_chameleon', r: 3, c: 3 }, { id: 'orchid_mantis', r: 0, c: 3 }, { id: 'greater_moonrat', r: 4, c: 4 }, { id: 'greater_moonrat', r: 2, c: 5 }]
      }
    },
    36: {
      stage: 36,
      allowedAnimals: 8,
      enemies: 13,
      enemyTypes: 'dumper, sprayer, contractor, boss',
      basic: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 8,
        speciesUsed: 4,
        allowedAnimals: 8,
        hpPenalty: 'Beex3(-50%HP)',
        clearSec: 49.7
      },
      advanced: {
        verified: true,
        usesFixedSquad: false,
        samePhasePile: true,
        animalsUsed: 8,
        speciesUsed: 4,
        allowedAnimals: 8,
        hpPenalty: 'Beex3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 43.1,
        customPlacement: [{ id: 'japanese_bee', r: 1, c: 0 }, { id: 'japanese_bee', r: 2, c: 0 }, { id: 'japanese_bee', r: 4, c: 0 }, { id: 'greater_moonrat', r: 1, c: 3 }, { id: 'mellers_chameleon', r: 3, c: 3 }, { id: 'orchid_mantis', r: 0, c: 3 }, { id: 'orchid_mantis', r: 2, c: 7 }, { id: 'greater_moonrat', r: 2, c: 5 }]
      }
    },
    37: {
      stage: 37,
      allowedAnimals: 8,
      enemies: 13,
      enemyTypes: 'contractor, dumper, sprayer',
      basic: {
        verified: true,
        usesFixedSquad: false,
        samePhasePile: true,
        animalsUsed: 8,
        speciesUsed: 4,
        allowedAnimals: 8,
        hpPenalty: 'Beex3(-50%HP)',
        clearSec: 42.6,
        customPlacement: [{ id: 'common_bee', r: 1, c: 0 }, { id: 'common_bee', r: 2, c: 0 }, { id: 'common_bee', r: 3, c: 0 }, { id: 'common_chameleon', r: 1, c: 3 }, { id: 'common_chameleon', r: 3, c: 3 }, { id: 'common_hedgehog', r: 4, c: 6 }, { id: 'common_mantis', r: 4, c: 7 }, { id: 'common_hedgehog', r: 2, c: 7 }]
      },
      advanced: {
        verified: true,
        usesFixedSquad: false,
        samePhasePile: true,
        animalsUsed: 8,
        speciesUsed: 4,
        allowedAnimals: 8,
        hpPenalty: 'Mantisx3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 42.2,
        customPlacement: [{ id: 'japanese_bee', r: 1, c: 0 }, { id: 'japanese_bee', r: 2, c: 0 }, { id: 'orchid_mantis', r: 4, c: 1 }, { id: 'greater_moonrat', r: 0, c: 1 }, { id: 'mellers_chameleon', r: 3, c: 3 }, { id: 'orchid_mantis', r: 0, c: 3 }, { id: 'orchid_mantis', r: 2, c: 6 }, { id: 'greater_moonrat', r: 2, c: 5 }]
      }
    },
    38: {
      stage: 38,
      allowedAnimals: 8,
      enemies: 13,
      enemyTypes: 'surveyor, dumper, contractor, sprayer, boss',
      basic: {
        verified: true,
        usesFixedSquad: false,
        samePhasePile: true,
        animalsUsed: 8,
        speciesUsed: 3,
        allowedAnimals: 8,
        hpPenalty: 'Beex4(-75%HP)',
        clearSec: 42.6,
        customPlacement: [{ id: 'common_bee', r: 1, c: 0 }, { id: 'common_bee', r: 2, c: 0 }, { id: 'common_bee', r: 3, c: 0 }, { id: 'common_chameleon', r: 1, c: 3 }, { id: 'common_chameleon', r: 3, c: 6 }, { id: 'common_bee', r: 4, c: 0 }, { id: 'common_mantis', r: 3, c: 7 }, { id: 'common_mantis', r: 2, c: 7 }]
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 8,
        speciesUsed: 4,
        allowedAnimals: 8,
        hpPenalty: 'Beex3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 30.8
      }
    },
    39: {
      stage: 39,
      allowedAnimals: 8,
      enemies: 13,
      enemyTypes: 'surveyor, dumper, contractor, sprayer, boss',
      basic: {
        verified: true,
        usesFixedSquad: false,
        samePhasePile: true,
        animalsUsed: 8,
        speciesUsed: 4,
        allowedAnimals: 8,
        hpPenalty: 'Beex4(-75%HP)',
        clearSec: 43.9,
        customPlacement: [{ id: 'common_bee', r: 1, c: 0 }, { id: 'common_bee', r: 2, c: 0 }, { id: 'common_bee', r: 3, c: 0 }, { id: 'common_chameleon', r: 2, c: 3 }, { id: 'common_hedgehog', r: 3, c: 4 }, { id: 'common_bee', r: 0, c: 0 }, { id: 'common_mantis', r: 3, c: 1 }, { id: 'common_chameleon', r: 2, c: 7 }]
      },
      advanced: {
        verified: true,
        usesFixedSquad: false,
        samePhasePile: true,
        animalsUsed: 8,
        speciesUsed: 3,
        allowedAnimals: 8,
        hpPenalty: 'Beex3(-50%HP),Hedgehogx3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 39.9,
        customPlacement: [{ id: 'japanese_bee', r: 1, c: 0 }, { id: 'japanese_bee', r: 2, c: 0 }, { id: 'japanese_bee', r: 3, c: 0 }, { id: 'greater_moonrat', r: 1, c: 3 }, { id: 'greater_moonrat', r: 3, c: 7 }, { id: 'orchid_mantis', r: 3, c: 1 }, { id: 'orchid_mantis', r: 0, c: 4 }, { id: 'greater_moonrat', r: 3, c: 5 }]
      }
    },
    40: {
      stage: 40,
      allowedAnimals: 8,
      enemies: 14,
      enemyTypes: 'surveyor, dumper, contractor, sprayer, boss',
      basic: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 8,
        speciesUsed: 4,
        allowedAnimals: 8,
        hpPenalty: 'Beex3(-50%HP)',
        clearSec: 51.0
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 8,
        speciesUsed: 4,
        allowedAnimals: 8,
        hpPenalty: 'Beex3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 50.7
      }
    },
    41: {
      stage: 41,
      allowedAnimals: 8,
      enemies: 14,
      enemyTypes: 'surveyor, dumper, contractor, sprayer, boss',
      basic: {
        verified: true,
        usesFixedSquad: false,
        samePhasePile: true,
        animalsUsed: 8,
        speciesUsed: 3,
        allowedAnimals: 8,
        hpPenalty: 'Beex4(-75%HP)',
        clearSec: 56.3,
        customPlacement: [{ id: 'common_bee', r: 1, c: 0 }, { id: 'common_bee', r: 2, c: 0 }, { id: 'common_bee', r: 3, c: 0 }, { id: 'common_chameleon', r: 1, c: 3 }, { id: 'common_chameleon', r: 4, c: 4 }, { id: 'common_hedgehog', r: 0, c: 6 }, { id: 'common_bee', r: 4, c: 0 }, { id: 'common_hedgehog', r: 2, c: 7 }]
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 8,
        speciesUsed: 4,
        allowedAnimals: 8,
        hpPenalty: 'Beex3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 51.2
      }
    },
    42: {
      stage: 42,
      allowedAnimals: 8,
      enemies: 14,
      enemyTypes: 'surveyor, contractor, sprayer, boss',
      basic: {
        verified: true,
        usesFixedSquad: false,
        samePhasePile: true,
        animalsUsed: 8,
        speciesUsed: 4,
        allowedAnimals: 8,
        hpPenalty: 'Beex3(-50%HP),Chameleonx3(-50%HP)',
        clearSec: 56.6,
        customPlacement: [{ id: 'common_bee', r: 1, c: 0 }, { id: 'common_bee', r: 2, c: 0 }, { id: 'common_bee', r: 3, c: 0 }, { id: 'common_chameleon', r: 1, c: 3 }, { id: 'common_chameleon', r: 3, c: 3 }, { id: 'common_chameleon', r: 1, c: 6 }, { id: 'common_mantis', r: 4, c: 7 }, { id: 'common_hedgehog', r: 2, c: 7 }]
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 8,
        speciesUsed: 4,
        allowedAnimals: 8,
        hpPenalty: 'Beex3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 49.7
      }
    },
    43: {
      stage: 43,
      allowedAnimals: 8,
      enemies: 14,
      enemyTypes: 'dumper, contractor, sprayer, boss',
      basic: {
        verified: true,
        usesFixedSquad: false,
        samePhasePile: true,
        animalsUsed: 8,
        speciesUsed: 3,
        allowedAnimals: 8,
        hpPenalty: 'Beex5(-87.5%HP)',
        clearSec: 49.3,
        customPlacement: [{ id: 'common_bee', r: 1, c: 0 }, { id: 'common_bee', r: 0, c: 0 }, { id: 'common_bee', r: 3, c: 0 }, { id: 'common_bee', r: 2, c: 0 }, { id: 'common_chameleon', r: 3, c: 3 }, { id: 'common_hedgehog', r: 3, c: 6 }, { id: 'common_bee', r: 4, c: 0 }, { id: 'common_hedgehog', r: 1, c: 7 }]
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 8,
        speciesUsed: 4,
        allowedAnimals: 8,
        hpPenalty: 'Beex3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 49.3
      }
    },
    44: {
      stage: 44,
      allowedAnimals: 8,
      enemies: 15,
      enemyTypes: 'dumper, contractor, sprayer, boss',
      basic: {
        verified: true,
        usesFixedSquad: false,
        samePhasePile: true,
        animalsUsed: 8,
        speciesUsed: 4,
        allowedAnimals: 8,
        hpPenalty: 'Beex3(-50%HP)',
        clearSec: 54.5,
        customPlacement: [{ id: 'common_bee', r: 1, c: 0 }, { id: 'common_bee', r: 2, c: 0 }, { id: 'common_bee', r: 3, c: 0 }, { id: 'common_mantis', r: 1, c: 5 }, { id: 'common_chameleon', r: 3, c: 4 }, { id: 'common_hedgehog', r: 4, c: 6 }, { id: 'common_mantis', r: 4, c: 5 }, { id: 'common_chameleon', r: 3, c: 5 }]
      },
      advanced: {
        verified: true,
        usesFixedSquad: false,
        samePhasePile: true,
        animalsUsed: 8,
        speciesUsed: 4,
        allowedAnimals: 8,
        hpPenalty: 'Beex3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 41.5,
        customPlacement: [{ id: 'japanese_bee', r: 1, c: 0 }, { id: 'japanese_bee', r: 2, c: 0 }, { id: 'japanese_bee', r: 4, c: 0 }, { id: 'greater_moonrat', r: 1, c: 3 }, { id: 'mellers_chameleon', r: 3, c: 3 }, { id: 'orchid_mantis', r: 0, c: 3 }, { id: 'orchid_mantis', r: 4, c: 3 }, { id: 'greater_moonrat', r: 1, c: 7 }]
      }
    },
    45: {
      stage: 45,
      allowedAnimals: 8,
      enemies: 15,
      enemyTypes: 'dumper, contractor, sprayer, boss',
      basic: {
        verified: true,
        usesFixedSquad: false,
        samePhasePile: false,
        animalsUsed: 8,
        speciesUsed: 4,
        allowedAnimals: 8,
        hpPenalty: 'Beex3(-50%HP)',
        clearSec: 56.3,
        customPlacement: [{ id: 'common_bee', r: 1, c: 0 }, { id: 'common_bee', r: 2, c: 0 }, { id: 'common_bee', r: 3, c: 0 }, { id: 'common_hedgehog', r: 1, c: 3 }, { id: 'common_chameleon', r: 3, c: 2 }, { id: 'common_mantis', r: 0, c: 6 }, { id: 'common_mantis', r: 1, c: 7 }, { id: 'common_hedgehog', r: 2, c: 7 }]
      },
      advanced: {
        verified: true,
        usesFixedSquad: false,
        samePhasePile: true,
        animalsUsed: 8,
        speciesUsed: 4,
        allowedAnimals: 8,
        hpPenalty: 'Beex3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 50.5,
        customPlacement: [{ id: 'japanese_bee', r: 1, c: 0 }, { id: 'japanese_bee', r: 2, c: 0 }, { id: 'japanese_bee', r: 4, c: 0 }, { id: 'greater_moonrat', r: 1, c: 4 }, { id: 'mellers_chameleon', r: 3, c: 3 }, { id: 'orchid_mantis', r: 0, c: 3 }, { id: 'orchid_mantis', r: 4, c: 4 }, { id: 'greater_moonrat', r: 2, c: 5 }]
      }
    },
    46: {
      stage: 46,
      allowedAnimals: 8,
      enemies: 15,
      enemyTypes: 'surveyor, dumper, contractor, sprayer, boss',
      basic: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 8,
        speciesUsed: 4,
        allowedAnimals: 8,
        hpPenalty: 'Beex3(-50%HP)',
        clearSec: 51.4
      },
      advanced: {
        verified: true,
        usesFixedSquad: false,
        samePhasePile: true,
        animalsUsed: 8,
        speciesUsed: 4,
        allowedAnimals: 8,
        hpPenalty: 'Beex3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 43.4,
        customPlacement: [{ id: 'japanese_bee', r: 1, c: 0 }, { id: 'japanese_bee', r: 2, c: 0 }, { id: 'japanese_bee', r: 4, c: 0 }, { id: 'greater_moonrat', r: 4, c: 7 }, { id: 'mellers_chameleon', r: 1, c: 3 }, { id: 'orchid_mantis', r: 2, c: 1 }, { id: 'orchid_mantis', r: 4, c: 6 }, { id: 'greater_moonrat', r: 2, c: 5 }]
      }
    },
    47: {
      stage: 47,
      allowedAnimals: 8,
      enemies: 16,
      enemyTypes: 'surveyor, dumper, contractor, sprayer, boss',
      basic: {
        verified: true,
        usesFixedSquad: false,
        samePhasePile: true,
        animalsUsed: 8,
        speciesUsed: 4,
        allowedAnimals: 8,
        hpPenalty: 'Beex4(-75%HP)',
        clearSec: 50.9,
        customPlacement: [{ id: 'common_bee', r: 1, c: 0 }, { id: 'common_bee', r: 2, c: 0 }, { id: 'common_bee', r: 3, c: 0 }, { id: 'common_bee', r: 4, c: 0 }, { id: 'common_chameleon', r: 3, c: 3 }, { id: 'common_hedgehog', r: 0, c: 6 }, { id: 'common_mantis', r: 4, c: 3 }, { id: 'common_hedgehog', r: 3, c: 6 }]
      },
      advanced: {
        verified: true,
        usesFixedSquad: false,
        samePhasePile: true,
        animalsUsed: 8,
        speciesUsed: 4,
        allowedAnimals: 8,
        hpPenalty: 'Beex3(-50%HP),Hedgehogx3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 50.9,
        customPlacement: [{ id: 'japanese_bee', r: 1, c: 0 }, { id: 'japanese_bee', r: 2, c: 0 }, { id: 'japanese_bee', r: 4, c: 0 }, { id: 'greater_moonrat', r: 1, c: 3 }, { id: 'mellers_chameleon', r: 3, c: 3 }, { id: 'orchid_mantis', r: 0, c: 3 }, { id: 'greater_moonrat', r: 4, c: 4 }, { id: 'greater_moonrat', r: 1, c: 5 }]
      }
    },
    48: {
      stage: 48,
      allowedAnimals: 8,
      enemies: 16,
      enemyTypes: 'surveyor, dumper, contractor, sprayer, boss',
      basic: {
        verified: true,
        usesFixedSquad: false,
        samePhasePile: true,
        animalsUsed: 8,
        speciesUsed: 4,
        allowedAnimals: 8,
        hpPenalty: 'Beex4(-75%HP)',
        clearSec: 50.5,
        customPlacement: [{ id: 'common_bee', r: 1, c: 0 }, { id: 'common_bee', r: 4, c: 0 }, { id: 'common_bee', r: 3, c: 0 }, { id: 'common_chameleon', r: 1, c: 3 }, { id: 'common_bee', r: 0, c: 0 }, { id: 'common_hedgehog', r: 0, c: 6 }, { id: 'common_mantis', r: 3, c: 7 }, { id: 'common_hedgehog', r: 2, c: 7 }]
      },
      advanced: {
        verified: true,
        usesFixedSquad: false,
        samePhasePile: true,
        animalsUsed: 8,
        speciesUsed: 4,
        allowedAnimals: 8,
        hpPenalty: 'Beex3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 57.4,
        customPlacement: [{ id: 'japanese_bee', r: 1, c: 0 }, { id: 'japanese_bee', r: 2, c: 0 }, { id: 'japanese_bee', r: 4, c: 0 }, { id: 'greater_moonrat', r: 1, c: 3 }, { id: 'mellers_chameleon', r: 3, c: 3 }, { id: 'orchid_mantis', r: 1, c: 1 }, { id: 'orchid_mantis', r: 3, c: 7 }, { id: 'greater_moonrat', r: 2, c: 5 }]
      }
    },
    49: {
      stage: 49,
      allowedAnimals: 8,
      enemies: 16,
      enemyTypes: 'surveyor, contractor, sprayer, boss',
      basic: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 8,
        speciesUsed: 4,
        allowedAnimals: 8,
        hpPenalty: 'Beex3(-50%HP)',
        clearSec: 50.9
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 8,
        speciesUsed: 4,
        allowedAnimals: 8,
        hpPenalty: 'Beex3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 50.0
      }
    },
    50: {
      stage: 50,
      allowedAnimals: 8,
      enemies: 16,
      enemyTypes: 'surveyor, dumper, contractor, sprayer, boss',
      basic: {
        verified: true,
        usesFixedSquad: false,
        samePhasePile: true,
        animalsUsed: 8,
        speciesUsed: 4,
        allowedAnimals: 8,
        hpPenalty: 'Beex3(-50%HP)',
        clearSec: 52.0,
        customPlacement: [{ id: 'common_bee', r: 1, c: 0 }, { id: 'common_bee', r: 2, c: 0 }, { id: 'common_bee', r: 3, c: 0 }, { id: 'common_chameleon', r: 1, c: 3 }, { id: 'common_chameleon', r: 3, c: 3 }, { id: 'common_hedgehog', r: 0, c: 6 }, { id: 'common_mantis', r: 4, c: 7 }, { id: 'common_hedgehog', r: 2, c: 6 }]
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        samePhasePile: true,
        animalsUsed: 8,
        speciesUsed: 4,
        allowedAnimals: 8,
        hpPenalty: 'Beex3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 41.0
      }
    },
    51: {
      stage: 51,
      allowedAnimals: 9,
      enemies: 17,
      enemyTypes: 'dumper, contractor, sprayer, boss',
      basic: {
        verified: true,
        usesFixedSquad: false,
        samePhasePile: true,
        animalsUsed: 9,
        speciesUsed: 4,
        allowedAnimals: 9,
        hpPenalty: 'Beex5(-87.5%HP)',
        clearSec: 50.9,
        customPlacement: [{ id: 'common_bee', r: 1, c: 0 }, { id: 'common_bee', r: 2, c: 0 }, { id: 'common_bee', r: 3, c: 0 }, { id: 'common_mantis', r: 1, c: 7 }, { id: 'common_hedgehog', r: 3, c: 4 }, { id: 'common_chameleon', r: 4, c: 6 }, { id: 'common_bee', r: 4, c: 0 }, { id: 'common_hedgehog', r: 3, c: 7 }, { id: 'common_bee', r: 0, c: 0 }]
      },
      advanced: {
        verified: true,
        usesFixedSquad: false,
        samePhasePile: true,
        animalsUsed: 9,
        speciesUsed: 4,
        allowedAnimals: 9,
        hpPenalty: 'Beex3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 49.7,
        customPlacement: [{ id: 'japanese_bee', r: 1, c: 0 }, { id: 'japanese_bee', r: 2, c: 0 }, { id: 'japanese_bee', r: 0, c: 0 }, { id: 'greater_moonrat', r: 1, c: 3 }, { id: 'mellers_chameleon', r: 2, c: 6 }, { id: 'orchid_mantis', r: 3, c: 7 }, { id: 'mellers_chameleon', r: 3, c: 6 }, { id: 'greater_moonrat', r: 3, c: 5 }, { id: 'orchid_mantis', r: 3, c: 1 }]
      }
    },
    52: {
      stage: 52,
      allowedAnimals: 9,
      enemies: 17,
      enemyTypes: 'surveyor, dumper, contractor, sprayer, boss',
      basic: {
        verified: true,
        usesFixedSquad: false,
        samePhasePile: false,
        animalsUsed: 9,
        speciesUsed: 4,
        allowedAnimals: 9,
        hpPenalty: 'Beex5(-87.5%HP)',
        clearSec: 36.6,
        customPlacement: [{ id: 'common_bee', r: 1, c: 0 }, { id: 'common_bee', r: 2, c: 0 }, { id: 'common_bee', r: 3, c: 0 }, { id: 'common_chameleon', r: 2, c: 5 }, { id: 'common_chameleon', r: 3, c: 3 }, { id: 'common_hedgehog', r: 1, c: 6 }, { id: 'common_bee', r: 4, c: 0 }, { id: 'common_mantis', r: 2, c: 7 }, { id: 'common_bee', r: 0, c: 0 }]
      },
      advanced: {
        verified: true,
        usesFixedSquad: false,
        samePhasePile: true,
        animalsUsed: 9,
        speciesUsed: 4,
        allowedAnimals: 9,
        hpPenalty: 'Beex3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 44.1,
        customPlacement: [{ id: 'japanese_bee', r: 1, c: 0 }, { id: 'japanese_bee', r: 2, c: 0 }, { id: 'japanese_bee', r: 4, c: 0 }, { id: 'greater_moonrat', r: 1, c: 4 }, { id: 'mellers_chameleon', r: 3, c: 3 }, { id: 'orchid_mantis', r: 0, c: 3 }, { id: 'orchid_mantis', r: 4, c: 4 }, { id: 'greater_moonrat', r: 2, c: 5 }, { id: 'mellers_chameleon', r: 2, c: 2 }]
      }
    },
    53: {
      stage: 53,
      allowedAnimals: 9,
      enemies: 17,
      enemyTypes: 'surveyor, dumper, contractor, sprayer, boss',
      basic: {
        verified: true,
        usesFixedSquad: false,
        samePhasePile: true,
        animalsUsed: 9,
        speciesUsed: 4,
        allowedAnimals: 9,
        hpPenalty: 'Beex4(-75%HP),Chameleonx3(-50%HP)',
        clearSec: 38.1,
        customPlacement: [{ id: 'common_bee', r: 1, c: 0 }, { id: 'common_bee', r: 2, c: 0 }, { id: 'common_bee', r: 3, c: 0 }, { id: 'common_chameleon', r: 0, c: 3 }, { id: 'common_chameleon', r: 3, c: 3 }, { id: 'common_bee', r: 0, c: 0 }, { id: 'common_mantis', r: 3, c: 6 }, { id: 'common_hedgehog', r: 1, c: 7 }, { id: 'common_chameleon', r: 2, c: 4 }]
      },
      advanced: {
        verified: true,
        usesFixedSquad: false,
        samePhasePile: true,
        animalsUsed: 9,
        speciesUsed: 4,
        allowedAnimals: 9,
        hpPenalty: 'Beex3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 49.6,
        customPlacement: [{ id: 'japanese_bee', r: 3, c: 0 }, { id: 'japanese_bee', r: 2, c: 0 }, { id: 'japanese_bee', r: 4, c: 0 }, { id: 'greater_moonrat', r: 1, c: 3 }, { id: 'mellers_chameleon', r: 3, c: 3 }, { id: 'orchid_mantis', r: 0, c: 3 }, { id: 'orchid_mantis', r: 4, c: 4 }, { id: 'mellers_chameleon', r: 2, c: 5 }, { id: 'greater_moonrat', r: 1, c: 6 }]
      }
    },
    54: {
      stage: 54,
      allowedAnimals: 9,
      enemies: 17,
      enemyTypes: 'surveyor, dumper, contractor, sprayer, boss',
      basic: {
        verified: true,
        usesFixedSquad: false,
        samePhasePile: true,
        animalsUsed: 9,
        speciesUsed: 4,
        allowedAnimals: 9,
        hpPenalty: 'Beex4(-75%HP)',
        clearSec: 51.1,
        customPlacement: [{ id: 'common_bee', r: 4, c: 0 }, { id: 'common_bee', r: 2, c: 0 }, { id: 'common_bee', r: 3, c: 0 }, { id: 'common_bee', r: 1, c: 0 }, { id: 'common_chameleon', r: 3, c: 4 }, { id: 'common_hedgehog', r: 0, c: 6 }, { id: 'common_mantis', r: 4, c: 7 }, { id: 'common_hedgehog', r: 3, c: 5 }, { id: 'common_chameleon', r: 3, c: 1 }]
      },
      advanced: {
        verified: true,
        usesFixedSquad: false,
        samePhasePile: true,
        animalsUsed: 9,
        speciesUsed: 4,
        allowedAnimals: 9,
        hpPenalty: 'Beex3(-50%HP),Hedgehogx3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 38.4,
        customPlacement: [{ id: 'japanese_bee', r: 1, c: 0 }, { id: 'japanese_bee', r: 2, c: 0 }, { id: 'japanese_bee', r: 4, c: 0 }, { id: 'greater_moonrat', r: 0, c: 5 }, { id: 'mellers_chameleon', r: 3, c: 3 }, { id: 'orchid_mantis', r: 0, c: 3 }, { id: 'orchid_mantis', r: 4, c: 4 }, { id: 'greater_moonrat', r: 2, c: 5 }, { id: 'greater_moonrat', r: 1, c: 1 }]
      }
    },
    55: {
      stage: 55,
      allowedAnimals: 9,
      enemies: 18,
      enemyTypes: 'surveyor, dumper, contractor, sprayer, boss',
      basic: {
        verified: true,
        usesFixedSquad: false,
        samePhasePile: true,
        animalsUsed: 9,
        speciesUsed: 3,
        allowedAnimals: 9,
        hpPenalty: 'Beex4(-75%HP),Chameleonx3(-50%HP)',
        clearSec: 50.8,
        customPlacement: [{ id: 'common_bee', r: 1, c: 0 }, { id: 'common_bee', r: 2, c: 0 }, { id: 'common_bee', r: 3, c: 0 }, { id: 'common_chameleon', r: 1, c: 3 }, { id: 'common_chameleon', r: 3, c: 6 }, { id: 'common_hedgehog', r: 0, c: 6 }, { id: 'common_bee', r: 4, c: 0 }, { id: 'common_hedgehog', r: 2, c: 7 }, { id: 'common_chameleon', r: 1, c: 4 }]
      },
      advanced: {
        verified: true,
        usesFixedSquad: false,
        samePhasePile: true,
        animalsUsed: 9,
        speciesUsed: 4,
        allowedAnimals: 9,
        hpPenalty: 'Beex3(-50%HP),Mantisx3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 56.3,
        customPlacement: [{ id: 'japanese_bee', r: 1, c: 0 }, { id: 'japanese_bee', r: 2, c: 0 }, { id: 'japanese_bee', r: 4, c: 0 }, { id: 'greater_moonrat', r: 1, c: 3 }, { id: 'mellers_chameleon', r: 3, c: 3 }, { id: 'orchid_mantis', r: 0, c: 3 }, { id: 'orchid_mantis', r: 4, c: 4 }, { id: 'greater_moonrat', r: 2, c: 5 }, { id: 'orchid_mantis', r: 3, c: 2 }]
      }
    },
    56: {
      stage: 56,
      allowedAnimals: 9,
      enemies: 18,
      enemyTypes: 'surveyor, contractor, sprayer, boss',
      basic: {
        verified: true,
        usesFixedSquad: false,
        samePhasePile: true,
        animalsUsed: 9,
        speciesUsed: 4,
        allowedAnimals: 9,
        hpPenalty: 'Beex4(-75%HP)',
        clearSec: 52.2,
        customPlacement: [{ id: 'common_bee', r: 4, c: 0 }, { id: 'common_bee', r: 2, c: 0 }, { id: 'common_bee', r: 3, c: 0 }, { id: 'common_bee', r: 1, c: 0 }, { id: 'common_chameleon', r: 3, c: 3 }, { id: 'common_hedgehog', r: 0, c: 6 }, { id: 'common_mantis', r: 4, c: 7 }, { id: 'common_hedgehog', r: 2, c: 7 }, { id: 'common_mantis', r: 3, c: 7 }]
      },
      advanced: {
        verified: true,
        usesFixedSquad: false,
        samePhasePile: true,
        animalsUsed: 9,
        speciesUsed: 4,
        allowedAnimals: 9,
        hpPenalty: 'Beex3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 56.6,
        customPlacement: [{ id: 'japanese_bee', r: 1, c: 0 }, { id: 'japanese_bee', r: 2, c: 0 }, { id: 'japanese_bee', r: 4, c: 0 }, { id: 'greater_moonrat', r: 1, c: 3 }, { id: 'mellers_chameleon', r: 3, c: 3 }, { id: 'orchid_mantis', r: 0, c: 3 }, { id: 'orchid_mantis', r: 4, c: 4 }, { id: 'greater_moonrat', r: 2, c: 5 }, { id: 'mellers_chameleon', r: 3, c: 1 }]
      }
    },
    57: {
      stage: 57,
      allowedAnimals: 9,
      enemies: 18,
      enemyTypes: 'dumper, contractor, sprayer, boss',
      basic: {
        verified: true,
        usesFixedSquad: false,
        samePhasePile: true,
        animalsUsed: 9,
        speciesUsed: 4,
        allowedAnimals: 9,
        hpPenalty: 'Beex4(-75%HP)',
        clearSec: 50.5,
        customPlacement: [{ id: 'common_bee', r: 1, c: 0 }, { id: 'common_bee', r: 2, c: 0 }, { id: 'common_bee', r: 3, c: 0 }, { id: 'common_chameleon', r: 1, c: 3 }, { id: 'common_chameleon', r: 3, c: 3 }, { id: 'common_hedgehog', r: 0, c: 6 }, { id: 'common_mantis', r: 2, c: 4 }, { id: 'common_hedgehog', r: 2, c: 7 }, { id: 'common_bee', r: 4, c: 0 }]
      },
      advanced: {
        verified: true,
        usesFixedSquad: false,
        samePhasePile: true,
        animalsUsed: 9,
        speciesUsed: 4,
        allowedAnimals: 9,
        hpPenalty: 'Beex4(-75%HP)',
        enemyHpMult: 1.5,
        clearSec: 50.9,
        customPlacement: [{ id: 'japanese_bee', r: 1, c: 0 }, { id: 'japanese_bee', r: 2, c: 0 }, { id: 'japanese_bee', r: 3, c: 0 }, { id: 'greater_moonrat', r: 1, c: 3 }, { id: 'mellers_chameleon', r: 3, c: 3 }, { id: 'orchid_mantis', r: 0, c: 3 }, { id: 'orchid_mantis', r: 1, c: 6 }, { id: 'greater_moonrat', r: 2, c: 5 }, { id: 'japanese_bee', r: 0, c: 0 }]
      }
    },
    58: {
      stage: 58,
      allowedAnimals: 9,
      enemies: 19,
      enemyTypes: 'dumper, contractor, sprayer, boss',
      basic: {
        verified: true,
        usesFixedSquad: false,
        samePhasePile: true,
        animalsUsed: 9,
        speciesUsed: 4,
        allowedAnimals: 9,
        hpPenalty: 'Beex3(-50%HP)',
        clearSec: 63.7,
        customPlacement: [{ id: 'common_bee', r: 1, c: 0 }, { id: 'common_bee', r: 2, c: 0 }, { id: 'common_bee', r: 4, c: 0 }, { id: 'common_chameleon', r: 2, c: 6 }, { id: 'common_chameleon', r: 3, c: 2 }, { id: 'common_hedgehog', r: 0, c: 6 }, { id: 'common_mantis', r: 0, c: 7 }, { id: 'common_hedgehog', r: 3, c: 7 }, { id: 'common_mantis', r: 3, c: 3 }]
      },
      advanced: {
        verified: true,
        usesFixedSquad: false,
        samePhasePile: true,
        animalsUsed: 9,
        speciesUsed: 4,
        allowedAnimals: 9,
        hpPenalty: 'Beex4(-75%HP)',
        enemyHpMult: 1.5,
        clearSec: 57.0,
        customPlacement: [{ id: 'japanese_bee', r: 1, c: 0 }, { id: 'japanese_bee', r: 2, c: 0 }, { id: 'japanese_bee', r: 4, c: 0 }, { id: 'greater_moonrat', r: 1, c: 3 }, { id: 'orchid_mantis', r: 3, c: 3 }, { id: 'orchid_mantis', r: 0, c: 6 }, { id: 'mellers_chameleon', r: 4, c: 4 }, { id: 'greater_moonrat', r: 0, c: 5 }, { id: 'japanese_bee', r: 3, c: 0 }]
      }
    },
    59: {
      stage: 59,
      allowedAnimals: 9,
      enemies: 19,
      enemyTypes: 'surveyor, dumper, contractor, sprayer, boss',
      basic: {
        verified: true,
        usesFixedSquad: false,
        samePhasePile: true,
        animalsUsed: 9,
        speciesUsed: 4,
        allowedAnimals: 9,
        hpPenalty: 'Beex4(-75%HP)',
        clearSec: 43.2,
        customPlacement: [{ id: 'common_bee', r: 1, c: 0 }, { id: 'common_bee', r: 2, c: 0 }, { id: 'common_bee', r: 3, c: 0 }, { id: 'common_chameleon', r: 2, c: 3 }, { id: 'common_chameleon', r: 3, c: 3 }, { id: 'common_hedgehog', r: 0, c: 6 }, { id: 'common_mantis', r: 4, c: 7 }, { id: 'common_hedgehog', r: 3, c: 6 }, { id: 'common_bee', r: 0, c: 0 }]
      },
      advanced: {
        verified: true,
        usesFixedSquad: false,
        samePhasePile: true,
        animalsUsed: 9,
        speciesUsed: 3,
        allowedAnimals: 9,
        hpPenalty: 'Mantisx4(-75%HP),Beex3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 43.8,
        customPlacement: [{ id: 'japanese_bee', r: 3, c: 0 }, { id: 'japanese_bee', r: 2, c: 0 }, { id: 'japanese_bee', r: 4, c: 0 }, { id: 'greater_moonrat', r: 1, c: 3 }, { id: 'orchid_mantis', r: 3, c: 3 }, { id: 'orchid_mantis', r: 0, c: 1 }, { id: 'orchid_mantis', r: 4, c: 4 }, { id: 'orchid_mantis', r: 2, c: 5 }, { id: 'greater_moonrat', r: 2, c: 4 }]
      }
    },
    60: {
      stage: 60,
      allowedAnimals: 9,
      enemies: 19,
      enemyTypes: 'surveyor, dumper, contractor, sprayer, boss',
      basic: {
        verified: true,
        usesFixedSquad: false,
        samePhasePile: true,
        animalsUsed: 9,
        speciesUsed: 4,
        allowedAnimals: 9,
        hpPenalty: 'Beex3(-50%HP)',
        clearSec: 54.2,
        customPlacement: [{ id: 'common_bee', r: 1, c: 0 }, { id: 'common_bee', r: 4, c: 0 }, { id: 'common_bee', r: 3, c: 0 }, { id: 'common_chameleon', r: 1, c: 3 }, { id: 'common_chameleon', r: 3, c: 6 }, { id: 'common_hedgehog', r: 0, c: 6 }, { id: 'common_mantis', r: 4, c: 7 }, { id: 'common_hedgehog', r: 2, c: 7 }, { id: 'common_mantis', r: 2, c: 4 }]
      },
      advanced: {
        verified: true,
        usesFixedSquad: false,
        samePhasePile: true,
        animalsUsed: 9,
        speciesUsed: 4,
        allowedAnimals: 9,
        hpPenalty: 'Beex3(-50%HP),Mantisx3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 56.6,
        customPlacement: [{ id: 'japanese_bee', r: 1, c: 0 }, { id: 'japanese_bee', r: 2, c: 0 }, { id: 'japanese_bee', r: 4, c: 0 }, { id: 'greater_moonrat', r: 1, c: 3 }, { id: 'mellers_chameleon', r: 3, c: 3 }, { id: 'orchid_mantis', r: 0, c: 3 }, { id: 'orchid_mantis', r: 4, c: 4 }, { id: 'greater_moonrat', r: 2, c: 5 }, { id: 'orchid_mantis', r: 1, c: 5 }]
      }
    }
  };

  function getSolution(stageNum, mode) {
    const rec = STAGES[stageNum];
    const m = mode === 'advanced' ? 'advanced' : 'basic';
    if (!rec || !rec[m]) return null;
    const entry = rec[m];
    const squad = FIXED_SQUADS[m];
    const basePlacement = (stageNum >= 31 && stageNum <= 50 && squad.phase2Placement) ? squad.phase2Placement : squad.placement;
    const baseLabel = (stageNum >= 31 && stageNum <= 50 && squad.phase2Label) ? squad.phase2Label : squad.label;
    const penNote = entry.hpPenalty && entry.hpPenalty !== '0%' ? ' · Penalty: ' + entry.hpPenalty : ' · No HP penalty';
    const strategy = (entry.usesFixedSquad ? baseLabel : entry.animalsUsed + '/' + entry.allowedAnimals + ' animals') + penNote;
    return {
      stage: stageNum,
      mode: m,
      verified: entry.verified,
      usesFixedSquad: entry.usesFixedSquad,
      animalsUsed: entry.animalsUsed,
      speciesUsed: entry.speciesUsed,
      allowedAnimals: entry.allowedAnimals,
      hpPenalty: entry.hpPenalty,
      enemyHpMult: m === 'advanced' ? 1.5 : 1.0,
      clearSec: entry.clearSec,
      strategy,
      placement: (entry.customPlacement || basePlacement).map(p => ({ id: p.id, r: p.r, c: p.c }))
    };
  }

  const api = {
    SOLVED_START: 1,
    SOLVED_END: 60,
    RULES,
    FIXED_SQUADS,
    STAGES,
    getSolution
  };
  window.StageSolutions = api;
  window.STAGE_SOLUTIONS = api;
})();
