// File: js/stage_solutions.js
// Summary: Verified deterministic solutions for Stages 1–40 of Animals vs. Tycoons
//          under the balanced rules: max 2 animals per family, max 4 distinct species,
//          max 7 animals total, 12 HP attackable Chameleons, and +50% Enemy HP in Advanced Mode.

(function () {
  'use strict';

  const RULES = {
    maxPerFamily: 2,
    maxSpecies: 4,
    maxAnimals: 7,
    chameleonHp: 12,
    advancedEnemyHpMult: 1.5
  };

  const FIXED_SQUADS = {
    basic: {
      mode: 'basic',
      speciesUsed: 4,
      animalsUsed: 7,
      maxPerFamily: 2,
      maxAllowedAnimals: 7,
      solvedWithFixed: '34 / 40 (Stages 1–30 unbroken + 32, 34, 35, 40; tailored 7-animal placements solve the remaining 6 stages)',
      strategy: '2 Common Bee Hives (L2/L3 C1) + 2 Common Chameleons (12 HP, L2/L4 C4) + 2 Common Mantises (L3 C5, L1 C7) + 1 Common Hedgehog (L5 C5).',
      placement: [{ id: 'common_bee', r: 1, c: 0 }, { id: 'common_bee', r: 2, c: 0 }, { id: 'common_chameleon', r: 1, c: 3 }, { id: 'common_chameleon', r: 3, c: 3 }, { id: 'common_mantis', r: 2, c: 4 }, { id: 'common_mantis', r: 0, c: 6 }, { id: 'common_hedgehog', r: 4, c: 4 }]
    },
    advanced: {
      mode: 'advanced',
      speciesUsed: 4,
      animalsUsed: 7,
      maxPerFamily: 2,
      maxAllowedAnimals: 7,
      enemyHpMult: 1.5,
      solvedWithFixed: '40 / 40 (ALL 40/40 stages verified with ONE Stage-1 Fixed Squad at +50% Enemy HP!)',
      strategy: "2 Japanese Honeybees (L2/L4 C1) + 2 Meller's Chameleons (12 HP, L2/L4 C4) + 2 Orchid Mantises (stealth, L1/L5 C5) + 1 Greater Moonrat (L3 C6).",
      placement: [{ id: 'japanese_bee', r: 1, c: 0 }, { id: 'japanese_bee', r: 3, c: 0 }, { id: 'mellers_chameleon', r: 1, c: 3 }, { id: 'mellers_chameleon', r: 3, c: 3 }, { id: 'orchid_mantis', r: 0, c: 4 }, { id: 'orchid_mantis', r: 4, c: 4 }, { id: 'greater_moonrat', r: 2, c: 5 }]
    }
  };

  const STAGES = {
    1: {
      stage: 1,
      enemies: 3,
      enemyTypes: 'surveyor',
      basic: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        clearSec: 16.6
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        enemyHpMult: 1.5,
        clearSec: 16.8
      }
    },
    2: {
      stage: 2,
      enemies: 3,
      enemyTypes: 'surveyor',
      basic: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        clearSec: 16.9
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        enemyHpMult: 1.5,
        clearSec: 16.9
      }
    },
    3: {
      stage: 3,
      enemies: 4,
      enemyTypes: 'surveyor',
      basic: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        clearSec: 17.3
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        enemyHpMult: 1.5,
        clearSec: 22.1
      }
    },
    4: {
      stage: 4,
      enemies: 4,
      enemyTypes: 'surveyor',
      basic: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        clearSec: 13.4
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        enemyHpMult: 1.5,
        clearSec: 17.3
      }
    },
    5: {
      stage: 5,
      enemies: 4,
      enemyTypes: 'surveyor',
      basic: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        clearSec: 21.6
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        enemyHpMult: 1.5,
        clearSec: 17.5
      }
    },
    6: {
      stage: 6,
      enemies: 4,
      enemyTypes: 'surveyor, contractor',
      basic: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        clearSec: 17.3
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        enemyHpMult: 1.5,
        clearSec: 17.5
      }
    },
    7: {
      stage: 7,
      enemies: 5,
      enemyTypes: 'surveyor',
      basic: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        clearSec: 21.7
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        enemyHpMult: 1.5,
        clearSec: 21.5
      }
    },
    8: {
      stage: 8,
      enemies: 5,
      enemyTypes: 'surveyor, contractor',
      basic: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        clearSec: 22.5
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        enemyHpMult: 1.5,
        clearSec: 19.1
      }
    },
    9: {
      stage: 9,
      enemies: 5,
      enemyTypes: 'surveyor, dumper, contractor',
      basic: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        clearSec: 21.6
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        enemyHpMult: 1.5,
        clearSec: 21.6
      }
    },
    10: {
      stage: 10,
      enemies: 5,
      enemyTypes: 'surveyor, contractor, dumper',
      basic: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        clearSec: 20.3
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        enemyHpMult: 1.5,
        clearSec: 17.7
      }
    },
    11: {
      stage: 11,
      enemies: 6,
      enemyTypes: 'surveyor, dumper, contractor',
      basic: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        clearSec: 27.5
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        enemyHpMult: 1.5,
        clearSec: 22.9
      }
    },
    12: {
      stage: 12,
      enemies: 6,
      enemyTypes: 'surveyor, dumper, contractor',
      basic: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        clearSec: 26.6
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        enemyHpMult: 1.5,
        clearSec: 21.2
      }
    },
    13: {
      stage: 13,
      enemies: 6,
      enemyTypes: 'surveyor, dumper, contractor',
      basic: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        clearSec: 26.6
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        enemyHpMult: 1.5,
        clearSec: 26.6
      }
    },
    14: {
      stage: 14,
      enemies: 7,
      enemyTypes: 'surveyor, contractor',
      basic: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        clearSec: 26.9
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        enemyHpMult: 1.5,
        clearSec: 32.2
      }
    },
    15: {
      stage: 15,
      enemies: 7,
      enemyTypes: 'surveyor, dumper, contractor',
      basic: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        clearSec: 27.2
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        enemyHpMult: 1.5,
        clearSec: 22.9
      }
    },
    16: {
      stage: 16,
      enemies: 7,
      enemyTypes: 'surveyor, dumper, contractor',
      basic: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        clearSec: 31.6
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        enemyHpMult: 1.5,
        clearSec: 26.9
      }
    },
    17: {
      stage: 17,
      enemies: 7,
      enemyTypes: 'surveyor, dumper, contractor',
      basic: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        clearSec: 27.5
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        enemyHpMult: 1.5,
        clearSec: 26.6
      }
    },
    18: {
      stage: 18,
      enemies: 8,
      enemyTypes: 'surveyor, dumper, contractor, sprayer',
      basic: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        clearSec: 32.6
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        enemyHpMult: 1.5,
        clearSec: 27.7
      }
    },
    19: {
      stage: 19,
      enemies: 8,
      enemyTypes: 'surveyor, dumper, contractor',
      basic: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        clearSec: 27.2
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        enemyHpMult: 1.5,
        clearSec: 29.3
      }
    },
    20: {
      stage: 20,
      enemies: 8,
      enemyTypes: 'surveyor, dumper, contractor, sprayer',
      basic: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        clearSec: 41.6
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        enemyHpMult: 1.5,
        clearSec: 35.2
      }
    },
    21: {
      stage: 21,
      enemies: 8,
      enemyTypes: 'surveyor, contractor, sprayer',
      basic: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        clearSec: 37.1
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        enemyHpMult: 1.5,
        clearSec: 27.5
      }
    },
    22: {
      stage: 22,
      enemies: 9,
      enemyTypes: 'surveyor, dumper, contractor, sprayer',
      basic: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        clearSec: 36.3
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        enemyHpMult: 1.5,
        clearSec: 32.5
      }
    },
    23: {
      stage: 23,
      enemies: 9,
      enemyTypes: 'surveyor, dumper, contractor, sprayer',
      basic: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        clearSec: 41.8
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        enemyHpMult: 1.5,
        clearSec: 27.5
      }
    },
    24: {
      stage: 24,
      enemies: 9,
      enemyTypes: 'surveyor, dumper, contractor, sprayer',
      basic: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        clearSec: 37.2
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        enemyHpMult: 1.5,
        clearSec: 27.5
      }
    },
    25: {
      stage: 25,
      enemies: 10,
      enemyTypes: 'surveyor, contractor, sprayer',
      basic: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        clearSec: 50.5
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        enemyHpMult: 1.5,
        clearSec: 36.2
      }
    },
    26: {
      stage: 26,
      enemies: 10,
      enemyTypes: 'surveyor, contractor, sprayer',
      basic: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        clearSec: 41.1
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        enemyHpMult: 1.5,
        clearSec: 31.3
      }
    },
    27: {
      stage: 27,
      enemies: 10,
      enemyTypes: 'surveyor, dumper, contractor, sprayer',
      basic: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        clearSec: 37.8
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        enemyHpMult: 1.5,
        clearSec: 32.5
      }
    },
    28: {
      stage: 28,
      enemies: 10,
      enemyTypes: 'dumper, contractor, sprayer',
      basic: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        clearSec: 36.7
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        enemyHpMult: 1.5,
        clearSec: 28.1
      }
    },
    29: {
      stage: 29,
      enemies: 11,
      enemyTypes: 'surveyor, dumper, contractor, sprayer',
      basic: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        clearSec: 41.0
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        enemyHpMult: 1.5,
        clearSec: 31.4
      }
    },
    30: {
      stage: 30,
      enemies: 11,
      enemyTypes: 'surveyor, contractor, sprayer',
      basic: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        clearSec: 36.9
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        enemyHpMult: 1.5,
        clearSec: 37.4
      }
    },
    31: {
      stage: 31,
      enemies: 11,
      enemyTypes: 'dumper, contractor, sprayer',
      basic: {
        verified: true,
        usesFixedSquad: false,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        clearSec: 41.0,
        customPlacement: [{ id: 'common_bee', r: 0, c: 0 }, { id: 'common_bee', r: 2, c: 0 }, { id: 'common_hedgehog', r: 0, c: 7 }, { id: 'common_chameleon', r: 2, c: 3 }, { id: 'common_mantis', r: 2, c: 7 }, { id: 'common_mantis', r: 1, c: 5 }, { id: 'common_hedgehog', r: 4, c: 4 }]
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        enemyHpMult: 1.5,
        clearSec: 29.8
      }
    },
    32: {
      stage: 32,
      enemies: 11,
      enemyTypes: 'surveyor, dumper, contractor',
      basic: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        clearSec: 36.5
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        enemyHpMult: 1.5,
        clearSec: 32.8
      }
    },
    33: {
      stage: 33,
      enemies: 12,
      enemyTypes: 'dumper, contractor, sprayer',
      basic: {
        verified: true,
        usesFixedSquad: false,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        clearSec: 45.9,
        customPlacement: [{ id: 'common_bee', r: 0, c: 0 }, { id: 'common_bee', r: 2, c: 0 }, { id: 'common_chameleon', r: 1, c: 6 }, { id: 'common_chameleon', r: 1, c: 1 }, { id: 'common_mantis', r: 2, c: 4 }, { id: 'common_hedgehog', r: 0, c: 6 }, { id: 'common_hedgehog', r: 4, c: 6 }]
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        enemyHpMult: 1.5,
        clearSec: 36.6
      }
    },
    34: {
      stage: 34,
      enemies: 12,
      enemyTypes: 'surveyor, dumper, contractor, sprayer',
      basic: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        clearSec: 41.9
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        enemyHpMult: 1.5,
        clearSec: 32.8
      }
    },
    35: {
      stage: 35,
      enemies: 12,
      enemyTypes: 'surveyor, dumper, contractor, sprayer, boss',
      basic: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        clearSec: 50.5
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        enemyHpMult: 1.5,
        clearSec: 41.6
      }
    },
    36: {
      stage: 36,
      enemies: 13,
      enemyTypes: 'surveyor, dumper, contractor, sprayer, boss',
      basic: {
        verified: true,
        usesFixedSquad: false,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        clearSec: 42.8,
        customPlacement: [{ id: 'common_bee', r: 4, c: 0 }, { id: 'common_bee', r: 2, c: 0 }, { id: 'common_chameleon', r: 2, c: 3 }, { id: 'common_chameleon', r: 4, c: 2 }, { id: 'common_mantis', r: 2, c: 7 }, { id: 'common_mantis', r: 0, c: 6 }, { id: 'common_hedgehog', r: 0, c: 4 }]
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        enemyHpMult: 1.5,
        clearSec: 46.1
      }
    },
    37: {
      stage: 37,
      enemies: 13,
      enemyTypes: 'surveyor, dumper, contractor, sprayer',
      basic: {
        verified: true,
        usesFixedSquad: false,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        clearSec: 47.6,
        customPlacement: [{ id: 'common_bee', r: 1, c: 0 }, { id: 'common_bee', r: 2, c: 0 }, { id: 'common_hedgehog', r: 1, c: 3 }, { id: 'common_chameleon', r: 4, c: 3 }, { id: 'common_mantis', r: 2, c: 4 }, { id: 'common_mantis', r: 0, c: 6 }, { id: 'common_hedgehog', r: 4, c: 4 }]
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        enemyHpMult: 1.5,
        clearSec: 31.6
      }
    },
    38: {
      stage: 38,
      enemies: 13,
      enemyTypes: 'surveyor, contractor, sprayer, boss',
      basic: {
        verified: true,
        usesFixedSquad: false,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        clearSec: 51.7,
        customPlacement: [{ id: 'common_bee', r: 4, c: 0 }, { id: 'common_bee', r: 3, c: 0 }, { id: 'common_chameleon', r: 1, c: 3 }, { id: 'common_chameleon', r: 3, c: 3 }, { id: 'common_mantis', r: 2, c: 6 }, { id: 'common_mantis', r: 0, c: 6 }, { id: 'common_hedgehog', r: 4, c: 4 }]
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        enemyHpMult: 1.5,
        clearSec: 56.1
      }
    },
    39: {
      stage: 39,
      enemies: 13,
      enemyTypes: 'surveyor, dumper, contractor, sprayer, boss',
      basic: {
        verified: true,
        usesFixedSquad: false,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        clearSec: 56.0,
        customPlacement: [{ id: 'common_bee', r: 1, c: 0 }, { id: 'common_bee', r: 2, c: 0 }, { id: 'common_chameleon', r: 1, c: 3 }, { id: 'common_chameleon', r: 3, c: 3 }, { id: 'common_mantis', r: 2, c: 4 }, { id: 'common_mantis', r: 0, c: 6 }, { id: 'common_hedgehog', r: 4, c: 1 }]
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        enemyHpMult: 1.5,
        clearSec: 36.0
      }
    },
    40: {
      stage: 40,
      enemies: 14,
      enemyTypes: 'dumper, contractor, sprayer, boss',
      basic: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        clearSec: 55.6
      },
      advanced: {
        verified: true,
        usesFixedSquad: true,
        animalsUsed: 7,
        speciesUsed: 4,
        allowedAnimals: 7,
        enemyHpMult: 1.5,
        clearSec: 52.4
      }
    }
  };

  function getSolution(stageNum, mode) {
    const m = mode === 'advanced' ? 'advanced' : 'basic';
    const rec = STAGES[stageNum];
    if (!rec) return null;
    const modeRec = rec[m];
    const fixed = FIXED_SQUADS[m];
    const pl = (modeRec && Array.isArray(modeRec.customPlacement)) ? modeRec.customPlacement : fixed.placement;
    return {
      stage: stageNum,
      mode: m,
      enemies: rec.enemies,
      allowedAnimals: modeRec.allowedAnimals,
      usesFixedSquad: modeRec.usesFixedSquad,
      verified: modeRec.verified,
      clearSec: modeRec.clearSec,
      strategy: modeRec.usesFixedSquad
        ? fixed.strategy
        : ('Stage-specific ' + pl.length + '-animal Basic counter formation (max 2 per family).'),
      placement: pl.map(p => ({ id: p.id, r: p.r, c: p.c }))
    };
  }

  window.StageSolutions = {
    SOLVED_START: 1,
    SOLVED_END: 40,
    TOTAL_CAMPAIGN_STAGES: 100,
    RULES,
    FIXED_SQUADS,
    STAGES,
    getSolution
  };
})();
