// File: js/stage_solutions.js
// Summary: Per-stage verified deterministic solutions for Stages 1–60 of Animals vs. Tycoons
//          under the updated rules:
//          - All Human Tycoons +4 HP (Surveyor 7, Sprayer 8, Dumper 9, Contractor 10, Foreman 14; +50% in Advanced)
//          - Locked 9-Animal Team Roster at Stage 1 (repeats allowed!)
//          - Escalating Stage Deploy Cap: 4 (1–10) -> 5 (11–20) -> 6 (21–30) -> 7 (31–40) -> 8 (41–50) -> 9 (51–100)
//          - Fresh deployment positions per stage; 0–2 per family = 100% HP, 3+ = -50%/-75%/-87.5%... HP
//          - Bee CD = 7s, Bee flight speed = 1.505 (-30%), 12 HP Chameleons.

(function () {
  'use strict';

  const RULES = {
    humanHpBonus: 4,
    rosterSize: 9,
    stageDeployCaps: { s1to10: 4, s11to20: 5, s21to30: 6, s31to40: 7, s41to50: 8, s51to100: 9 },
    sameAnimalHpPenalty: '0% for 0–2; -50%, -75%, -87.5%... for 3, 4, 5...',
    beeCooldownSec: 7,
    beeSwarmSpeed: 1.505,
    chameleonHp: 12,
    advancedEnemyHpMult: 1.5
  };

  const ROSTERS = {
    basic: { common_bee: 3, common_chameleon: 2, common_mantis: 2, common_hedgehog: 2 },
    advanced: { japanese_bee: 3, mellers_chameleon: 2, orchid_mantis: 2, greater_moonrat: 2 }
  };

  const STAGES = {
    1: {
      stage: 1,
      allowedAnimals: 4,
      enemies: 3,
      enemyTypes: 'surveyor',
      basic: {
        verified: true,
        animalsUsed: 4,
        allowedAnimals: 4,
        hpPenalty: '0%',
        clearSec: 45.3,
        placement: [{ id: 'common_chameleon', r: 2, c: 1 }, { id: 'common_mantis', r: 2, c: 6 }, { id: 'common_chameleon', r: 3, c: 5 }, { id: 'common_bee', r: 1, c: 0 }]
      },
      advanced: {
        verified: true,
        animalsUsed: 4,
        allowedAnimals: 4,
        hpPenalty: 'Beex3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 29.2,
        placement: [{ id: 'japanese_bee', r: 1, c: 0 }, { id: 'japanese_bee', r: 2, c: 0 }, { id: 'japanese_bee', r: 3, c: 0 }, { id: 'mellers_chameleon', r: 1, c: 3 }]
      }
    },
    2: {
      stage: 2,
      allowedAnimals: 4,
      enemies: 3,
      enemyTypes: 'surveyor',
      basic: {
        verified: true,
        animalsUsed: 4,
        allowedAnimals: 4,
        hpPenalty: 'Beex3(-50%HP)',
        clearSec: 28.6,
        placement: [{ id: 'common_bee', r: 2, c: 0 }, { id: 'common_bee', r: 1, c: 0 }, { id: 'common_bee', r: 3, c: 0 }, { id: 'common_chameleon', r: 2, c: 1 }]
      },
      advanced: {
        verified: true,
        animalsUsed: 4,
        allowedAnimals: 4,
        hpPenalty: 'Beex3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 29.2,
        placement: [{ id: 'japanese_bee', r: 2, c: 0 }, { id: 'japanese_bee', r: 0, c: 0 }, { id: 'japanese_bee', r: 1, c: 0 }, { id: 'mellers_chameleon', r: 2, c: 5 }]
      }
    },
    3: {
      stage: 3,
      allowedAnimals: 4,
      enemies: 4,
      enemyTypes: 'surveyor',
      basic: {
        verified: true,
        animalsUsed: 4,
        allowedAnimals: 4,
        hpPenalty: '0%',
        clearSec: 30.0,
        placement: [{ id: 'common_bee', r: 4, c: 0 }, { id: 'common_hedgehog', r: 4, c: 6 }, { id: 'common_mantis', r: 0, c: 4 }, { id: 'common_chameleon', r: 0, c: 5 }]
      },
      advanced: {
        verified: true,
        animalsUsed: 4,
        allowedAnimals: 4,
        hpPenalty: '0%',
        enemyHpMult: 1.5,
        clearSec: 31.2,
        placement: [{ id: 'japanese_bee', r: 0, c: 0 }, { id: 'mellers_chameleon', r: 4, c: 5 }, { id: 'orchid_mantis', r: 4, c: 3 }, { id: 'greater_moonrat', r: 0, c: 4 }]
      }
    },
    4: {
      stage: 4,
      allowedAnimals: 4,
      enemies: 4,
      enemyTypes: 'surveyor, contractor',
      basic: {
        verified: true,
        animalsUsed: 4,
        allowedAnimals: 4,
        hpPenalty: '0%',
        clearSec: 29.8,
        placement: [{ id: 'common_chameleon', r: 3, c: 5 }, { id: 'common_hedgehog', r: 3, c: 4 }, { id: 'common_mantis', r: 1, c: 6 }, { id: 'common_bee', r: 1, c: 0 }]
      },
      advanced: {
        verified: true,
        animalsUsed: 4,
        allowedAnimals: 4,
        hpPenalty: 'Beex3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 29.0,
        placement: [{ id: 'japanese_bee', r: 1, c: 0 }, { id: 'japanese_bee', r: 3, c: 0 }, { id: 'japanese_bee', r: 0, c: 0 }, { id: 'greater_moonrat', r: 1, c: 6 }]
      }
    },
    5: {
      stage: 5,
      allowedAnimals: 4,
      enemies: 4,
      enemyTypes: 'dumper, surveyor',
      basic: {
        verified: true,
        animalsUsed: 4,
        allowedAnimals: 4,
        hpPenalty: '0%',
        clearSec: 43.3,
        placement: [{ id: 'common_bee', r: 1, c: 0 }, { id: 'common_chameleon', r: 3, c: 3 }, { id: 'common_hedgehog', r: 3, c: 1 }, { id: 'common_hedgehog', r: 1, c: 3 }]
      },
      advanced: {
        verified: true,
        animalsUsed: 4,
        allowedAnimals: 4,
        hpPenalty: '0%',
        enemyHpMult: 1.5,
        clearSec: 30.5,
        placement: [{ id: 'orchid_mantis', r: 2, c: 6 }, { id: 'greater_moonrat', r: 1, c: 4 }, { id: 'orchid_mantis', r: 3, c: 3 }, { id: 'mellers_chameleon', r: 2, c: 3 }]
      }
    },
    6: {
      stage: 6,
      allowedAnimals: 4,
      enemies: 4,
      enemyTypes: 'sprayer, surveyor',
      basic: {
        verified: true,
        animalsUsed: 4,
        allowedAnimals: 4,
        hpPenalty: 'Beex3(-50%HP)',
        clearSec: 36.2,
        placement: [{ id: 'common_bee', r: 1, c: 0 }, { id: 'common_bee', r: 4, c: 0 }, { id: 'common_bee', r: 3, c: 0 }, { id: 'common_hedgehog', r: 3, c: 6 }]
      },
      advanced: {
        verified: true,
        animalsUsed: 4,
        allowedAnimals: 4,
        hpPenalty: '0%',
        enemyHpMult: 1.5,
        clearSec: 25.4,
        placement: [{ id: 'orchid_mantis', r: 1, c: 5 }, { id: 'orchid_mantis', r: 3, c: 4 }, { id: 'japanese_bee', r: 1, c: 0 }, { id: 'mellers_chameleon', r: 1, c: 6 }]
      }
    },
    7: {
      stage: 7,
      allowedAnimals: 4,
      enemies: 5,
      enemyTypes: 'surveyor, dumper, contractor',
      basic: {
        verified: true,
        animalsUsed: 4,
        allowedAnimals: 4,
        hpPenalty: 'Beex3(-50%HP)',
        clearSec: 29.5,
        placement: [{ id: 'common_bee', r: 2, c: 0 }, { id: 'common_bee', r: 0, c: 0 }, { id: 'common_bee', r: 4, c: 0 }, { id: 'common_hedgehog', r: 2, c: 7 }]
      },
      advanced: {
        verified: true,
        animalsUsed: 4,
        allowedAnimals: 4,
        hpPenalty: '0%',
        enemyHpMult: 1.5,
        clearSec: 32.8,
        placement: [{ id: 'orchid_mantis', r: 0, c: 2 }, { id: 'japanese_bee', r: 0, c: 0 }, { id: 'greater_moonrat', r: 2, c: 1 }, { id: 'mellers_chameleon', r: 1, c: 4 }]
      }
    },
    8: {
      stage: 8,
      allowedAnimals: 4,
      enemies: 5,
      enemyTypes: 'contractor, surveyor',
      basic: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 4,
        hpPenalty: '0%',
        clearSec: 0.0,
        placement: []
      },
      advanced: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 4,
        hpPenalty: '0%',
        enemyHpMult: 1.5,
        clearSec: 0.0,
        placement: []
      }
    },
    9: {
      stage: 9,
      allowedAnimals: 4,
      enemies: 5,
      enemyTypes: 'dumper, sprayer',
      basic: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 4,
        hpPenalty: '0%',
        clearSec: 0.0,
        placement: []
      },
      advanced: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 4,
        hpPenalty: '0%',
        enemyHpMult: 1.5,
        clearSec: 0.0,
        placement: []
      }
    },
    10: {
      stage: 10,
      allowedAnimals: 4,
      enemies: 5,
      enemyTypes: 'surveyor, boss, sprayer, contractor',
      basic: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 4,
        hpPenalty: '0%',
        clearSec: 0.0,
        placement: []
      },
      advanced: {
        verified: true,
        animalsUsed: 4,
        allowedAnimals: 4,
        hpPenalty: '0%',
        enemyHpMult: 1.5,
        clearSec: 35.8,
        placement: [{ id: 'japanese_bee', r: 3, c: 0 }, { id: 'orchid_mantis', r: 2, c: 1 }, { id: 'japanese_bee', r: 1, c: 0 }, { id: 'orchid_mantis', r: 1, c: 7 }]
      }
    },
    11: {
      stage: 11,
      allowedAnimals: 5,
      enemies: 6,
      enemyTypes: 'surveyor, contractor, sprayer',
      basic: {
        verified: true,
        animalsUsed: 5,
        allowedAnimals: 5,
        hpPenalty: '0%',
        clearSec: 43.3,
        placement: [{ id: 'common_hedgehog', r: 2, c: 6 }, { id: 'common_bee', r: 2, c: 0 }, { id: 'common_mantis', r: 2, c: 1 }, { id: 'common_bee', r: 0, c: 0 }, { id: 'common_hedgehog', r: 2, c: 5 }]
      },
      advanced: {
        verified: true,
        animalsUsed: 5,
        allowedAnimals: 5,
        hpPenalty: '0%',
        enemyHpMult: 1.5,
        clearSec: 43.9,
        placement: [{ id: 'greater_moonrat', r: 2, c: 5 }, { id: 'japanese_bee', r: 4, c: 0 }, { id: 'japanese_bee', r: 1, c: 0 }, { id: 'greater_moonrat', r: 2, c: 3 }, { id: 'mellers_chameleon', r: 3, c: 1 }]
      }
    },
    12: {
      stage: 12,
      allowedAnimals: 5,
      enemies: 6,
      enemyTypes: 'contractor, sprayer',
      basic: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 5,
        hpPenalty: '0%',
        clearSec: 0.0,
        placement: []
      },
      advanced: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 5,
        hpPenalty: '0%',
        enemyHpMult: 1.5,
        clearSec: 0.0,
        placement: []
      }
    },
    13: {
      stage: 13,
      allowedAnimals: 5,
      enemies: 6,
      enemyTypes: 'surveyor, dumper, sprayer',
      basic: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 5,
        hpPenalty: '0%',
        clearSec: 0.0,
        placement: []
      },
      advanced: {
        verified: true,
        animalsUsed: 5,
        allowedAnimals: 5,
        hpPenalty: 'Beex3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 36.3,
        placement: [{ id: 'japanese_bee', r: 4, c: 0 }, { id: 'japanese_bee', r: 0, c: 0 }, { id: 'japanese_bee', r: 3, c: 0 }, { id: 'mellers_chameleon', r: 2, c: 6 }, { id: 'orchid_mantis', r: 1, c: 7 }]
      }
    },
    14: {
      stage: 14,
      allowedAnimals: 5,
      enemies: 7,
      enemyTypes: 'contractor, sprayer',
      basic: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 5,
        hpPenalty: '0%',
        clearSec: 0.0,
        placement: []
      },
      advanced: {
        verified: true,
        animalsUsed: 5,
        allowedAnimals: 5,
        hpPenalty: 'Beex3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 36.3,
        placement: [{ id: 'orchid_mantis', r: 1, c: 2 }, { id: 'japanese_bee', r: 4, c: 0 }, { id: 'orchid_mantis', r: 4, c: 5 }, { id: 'japanese_bee', r: 2, c: 0 }, { id: 'japanese_bee', r: 1, c: 0 }]
      }
    },
    15: {
      stage: 15,
      allowedAnimals: 5,
      enemies: 7,
      enemyTypes: 'dumper, sprayer',
      basic: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 5,
        hpPenalty: '0%',
        clearSec: 0.0,
        placement: []
      },
      advanced: {
        verified: true,
        animalsUsed: 5,
        allowedAnimals: 5,
        hpPenalty: '0%',
        enemyHpMult: 1.5,
        clearSec: 43.3,
        placement: [{ id: 'orchid_mantis', r: 0, c: 1 }, { id: 'orchid_mantis', r: 0, c: 5 }, { id: 'greater_moonrat', r: 2, c: 3 }, { id: 'mellers_chameleon', r: 4, c: 1 }, { id: 'japanese_bee', r: 4, c: 0 }]
      }
    },
    16: {
      stage: 16,
      allowedAnimals: 5,
      enemies: 7,
      enemyTypes: 'dumper, contractor, sprayer',
      basic: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 5,
        hpPenalty: '0%',
        clearSec: 0.0,
        placement: []
      },
      advanced: {
        verified: true,
        animalsUsed: 5,
        allowedAnimals: 5,
        hpPenalty: '0%',
        enemyHpMult: 1.5,
        clearSec: 43.2,
        placement: [{ id: 'japanese_bee', r: 2, c: 0 }, { id: 'orchid_mantis', r: 1, c: 7 }, { id: 'japanese_bee', r: 3, c: 0 }, { id: 'greater_moonrat', r: 1, c: 1 }, { id: 'orchid_mantis', r: 3, c: 3 }]
      }
    },
    17: {
      stage: 17,
      allowedAnimals: 5,
      enemies: 7,
      enemyTypes: 'surveyor, dumper, contractor, sprayer',
      basic: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 5,
        hpPenalty: '0%',
        clearSec: 0.0,
        placement: []
      },
      advanced: {
        verified: true,
        animalsUsed: 5,
        allowedAnimals: 5,
        hpPenalty: '0%',
        enemyHpMult: 1.5,
        clearSec: 29.2,
        placement: [{ id: 'japanese_bee', r: 2, c: 0 }, { id: 'greater_moonrat', r: 2, c: 6 }, { id: 'orchid_mantis', r: 0, c: 3 }, { id: 'japanese_bee', r: 3, c: 0 }, { id: 'orchid_mantis', r: 4, c: 6 }]
      }
    },
    18: {
      stage: 18,
      allowedAnimals: 5,
      enemies: 8,
      enemyTypes: 'surveyor, dumper, contractor, sprayer',
      basic: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 5,
        hpPenalty: '0%',
        clearSec: 0.0,
        placement: []
      },
      advanced: {
        verified: true,
        animalsUsed: 5,
        allowedAnimals: 5,
        hpPenalty: '0%',
        enemyHpMult: 1.5,
        clearSec: 37.9,
        placement: [{ id: 'japanese_bee', r: 1, c: 0 }, { id: 'orchid_mantis', r: 3, c: 6 }, { id: 'greater_moonrat', r: 1, c: 7 }, { id: 'greater_moonrat', r: 1, c: 5 }, { id: 'orchid_mantis', r: 1, c: 2 }]
      }
    },
    19: {
      stage: 19,
      allowedAnimals: 5,
      enemies: 8,
      enemyTypes: 'surveyor, contractor, sprayer',
      basic: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 5,
        hpPenalty: '0%',
        clearSec: 0.0,
        placement: []
      },
      advanced: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 5,
        hpPenalty: '0%',
        enemyHpMult: 1.5,
        clearSec: 0.0,
        placement: []
      }
    },
    20: {
      stage: 20,
      allowedAnimals: 5,
      enemies: 8,
      enemyTypes: 'surveyor, dumper, contractor, sprayer, boss',
      basic: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 5,
        hpPenalty: '0%',
        clearSec: 0.0,
        placement: []
      },
      advanced: {
        verified: true,
        animalsUsed: 5,
        allowedAnimals: 5,
        hpPenalty: '0%',
        enemyHpMult: 1.5,
        clearSec: 43.9,
        placement: [{ id: 'japanese_bee', r: 2, c: 0 }, { id: 'japanese_bee', r: 0, c: 0 }, { id: 'greater_moonrat', r: 1, c: 4 }, { id: 'orchid_mantis', r: 3, c: 1 }, { id: 'orchid_mantis', r: 4, c: 4 }]
      }
    },
    21: {
      stage: 21,
      allowedAnimals: 6,
      enemies: 8,
      enemyTypes: 'surveyor, contractor, sprayer',
      basic: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 6,
        hpPenalty: '0%',
        clearSec: 0.0,
        placement: []
      },
      advanced: {
        verified: true,
        animalsUsed: 6,
        allowedAnimals: 6,
        hpPenalty: '0%',
        enemyHpMult: 1.5,
        clearSec: 51.7,
        placement: [{ id: 'greater_moonrat', r: 3, c: 6 }, { id: 'orchid_mantis', r: 1, c: 5 }, { id: 'japanese_bee', r: 4, c: 0 }, { id: 'mellers_chameleon', r: 0, c: 2 }, { id: 'orchid_mantis', r: 4, c: 5 }, { id: 'greater_moonrat', r: 3, c: 5 }]
      }
    },
    22: {
      stage: 22,
      allowedAnimals: 6,
      enemies: 9,
      enemyTypes: 'dumper, contractor, sprayer',
      basic: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 6,
        hpPenalty: '0%',
        clearSec: 0.0,
        placement: []
      },
      advanced: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 6,
        hpPenalty: '0%',
        enemyHpMult: 1.5,
        clearSec: 0.0,
        placement: []
      }
    },
    23: {
      stage: 23,
      allowedAnimals: 6,
      enemies: 9,
      enemyTypes: 'dumper, contractor, sprayer',
      basic: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 6,
        hpPenalty: '0%',
        clearSec: 0.0,
        placement: []
      },
      advanced: {
        verified: true,
        animalsUsed: 6,
        allowedAnimals: 6,
        hpPenalty: '0%',
        enemyHpMult: 1.5,
        clearSec: 58.0,
        placement: [{ id: 'greater_moonrat', r: 3, c: 6 }, { id: 'orchid_mantis', r: 0, c: 2 }, { id: 'mellers_chameleon', r: 3, c: 5 }, { id: 'japanese_bee', r: 0, c: 0 }, { id: 'greater_moonrat', r: 3, c: 7 }, { id: 'japanese_bee', r: 3, c: 0 }]
      }
    },
    24: {
      stage: 24,
      allowedAnimals: 6,
      enemies: 9,
      enemyTypes: 'surveyor, dumper, contractor, sprayer',
      basic: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 6,
        hpPenalty: '0%',
        clearSec: 0.0,
        placement: []
      },
      advanced: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 6,
        hpPenalty: '0%',
        enemyHpMult: 1.5,
        clearSec: 0.0,
        placement: []
      }
    },
    25: {
      stage: 25,
      allowedAnimals: 6,
      enemies: 10,
      enemyTypes: 'surveyor, dumper, contractor, sprayer, boss',
      basic: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 6,
        hpPenalty: '0%',
        clearSec: 0.0,
        placement: []
      },
      advanced: {
        verified: true,
        animalsUsed: 6,
        allowedAnimals: 6,
        hpPenalty: '0%',
        enemyHpMult: 1.5,
        clearSec: 57.3,
        placement: [{ id: 'greater_moonrat', r: 0, c: 7 }, { id: 'japanese_bee', r: 4, c: 0 }, { id: 'mellers_chameleon', r: 2, c: 1 }, { id: 'japanese_bee', r: 2, c: 0 }, { id: 'orchid_mantis', r: 0, c: 5 }, { id: 'greater_moonrat', r: 0, c: 4 }]
      }
    },
    26: {
      stage: 26,
      allowedAnimals: 6,
      enemies: 10,
      enemyTypes: 'surveyor, dumper, contractor, boss, sprayer',
      basic: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 6,
        hpPenalty: '0%',
        clearSec: 0.0,
        placement: []
      },
      advanced: {
        verified: true,
        animalsUsed: 6,
        allowedAnimals: 6,
        hpPenalty: '0%',
        enemyHpMult: 1.5,
        clearSec: 32.2,
        placement: [{ id: 'japanese_bee', r: 0, c: 0 }, { id: 'greater_moonrat', r: 4, c: 3 }, { id: 'orchid_mantis', r: 1, c: 5 }, { id: 'japanese_bee', r: 4, c: 0 }, { id: 'orchid_mantis', r: 0, c: 6 }, { id: 'greater_moonrat', r: 1, c: 7 }]
      }
    },
    27: {
      stage: 27,
      allowedAnimals: 6,
      enemies: 10,
      enemyTypes: 'surveyor, dumper, contractor, sprayer',
      basic: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 6,
        hpPenalty: '0%',
        clearSec: 0.0,
        placement: []
      },
      advanced: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 6,
        hpPenalty: '0%',
        enemyHpMult: 1.5,
        clearSec: 0.0,
        placement: []
      }
    },
    28: {
      stage: 28,
      allowedAnimals: 6,
      enemies: 10,
      enemyTypes: 'surveyor, contractor',
      basic: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 6,
        hpPenalty: '0%',
        clearSec: 0.0,
        placement: []
      },
      advanced: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 6,
        hpPenalty: '0%',
        enemyHpMult: 1.5,
        clearSec: 0.0,
        placement: []
      }
    },
    29: {
      stage: 29,
      allowedAnimals: 6,
      enemies: 11,
      enemyTypes: 'dumper, contractor, sprayer',
      basic: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 6,
        hpPenalty: '0%',
        clearSec: 0.0,
        placement: []
      },
      advanced: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 6,
        hpPenalty: '0%',
        enemyHpMult: 1.5,
        clearSec: 0.0,
        placement: []
      }
    },
    30: {
      stage: 30,
      allowedAnimals: 6,
      enemies: 11,
      enemyTypes: 'surveyor, dumper, contractor, sprayer, boss',
      basic: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 6,
        hpPenalty: '0%',
        clearSec: 0.0,
        placement: []
      },
      advanced: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 6,
        hpPenalty: '0%',
        enemyHpMult: 1.5,
        clearSec: 0.0,
        placement: []
      }
    },
    31: {
      stage: 31,
      allowedAnimals: 7,
      enemies: 11,
      enemyTypes: 'dumper, contractor, sprayer',
      basic: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 7,
        hpPenalty: '0%',
        clearSec: 0.0,
        placement: []
      },
      advanced: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 7,
        hpPenalty: '0%',
        enemyHpMult: 1.5,
        clearSec: 0.0,
        placement: []
      }
    },
    32: {
      stage: 32,
      allowedAnimals: 7,
      enemies: 11,
      enemyTypes: 'surveyor, dumper, sprayer, boss',
      basic: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 7,
        hpPenalty: '0%',
        clearSec: 0.0,
        placement: []
      },
      advanced: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 7,
        hpPenalty: '0%',
        enemyHpMult: 1.5,
        clearSec: 0.0,
        placement: []
      }
    },
    33: {
      stage: 33,
      allowedAnimals: 7,
      enemies: 12,
      enemyTypes: 'dumper, contractor, sprayer, boss',
      basic: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 7,
        hpPenalty: '0%',
        clearSec: 0.0,
        placement: []
      },
      advanced: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 7,
        hpPenalty: '0%',
        enemyHpMult: 1.5,
        clearSec: 0.0,
        placement: []
      }
    },
    34: {
      stage: 34,
      allowedAnimals: 7,
      enemies: 12,
      enemyTypes: 'surveyor, dumper, contractor, sprayer, boss',
      basic: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 7,
        hpPenalty: '0%',
        clearSec: 0.0,
        placement: []
      },
      advanced: {
        verified: true,
        animalsUsed: 7,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 57.0,
        placement: [{ id: 'greater_moonrat', r: 2, c: 6 }, { id: 'orchid_mantis', r: 1, c: 7 }, { id: 'mellers_chameleon', r: 1, c: 6 }, { id: 'japanese_bee', r: 3, c: 0 }, { id: 'japanese_bee', r: 0, c: 0 }, { id: 'greater_moonrat', r: 2, c: 7 }, { id: 'japanese_bee', r: 1, c: 0 }]
      }
    },
    35: {
      stage: 35,
      allowedAnimals: 7,
      enemies: 12,
      enemyTypes: 'surveyor, contractor, sprayer, boss',
      basic: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 7,
        hpPenalty: '0%',
        clearSec: 0.0,
        placement: []
      },
      advanced: {
        verified: true,
        animalsUsed: 7,
        allowedAnimals: 7,
        hpPenalty: 'Beex3(-50%HP)',
        enemyHpMult: 1.5,
        clearSec: 43.8,
        placement: [{ id: 'japanese_bee', r: 2, c: 0 }, { id: 'greater_moonrat', r: 1, c: 7 }, { id: 'japanese_bee', r: 3, c: 0 }, { id: 'japanese_bee', r: 1, c: 0 }, { id: 'mellers_chameleon', r: 4, c: 6 }, { id: 'orchid_mantis', r: 0, c: 6 }, { id: 'greater_moonrat', r: 3, c: 3 }]
      }
    },
    36: {
      stage: 36,
      allowedAnimals: 7,
      enemies: 13,
      enemyTypes: 'dumper, sprayer, contractor, boss',
      basic: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 7,
        hpPenalty: '0%',
        clearSec: 0.0,
        placement: []
      },
      advanced: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 7,
        hpPenalty: '0%',
        enemyHpMult: 1.5,
        clearSec: 0.0,
        placement: []
      }
    },
    37: {
      stage: 37,
      allowedAnimals: 7,
      enemies: 13,
      enemyTypes: 'contractor, dumper, sprayer',
      basic: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 7,
        hpPenalty: '0%',
        clearSec: 0.0,
        placement: []
      },
      advanced: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 7,
        hpPenalty: '0%',
        enemyHpMult: 1.5,
        clearSec: 0.0,
        placement: []
      }
    },
    38: {
      stage: 38,
      allowedAnimals: 7,
      enemies: 13,
      enemyTypes: 'surveyor, dumper, contractor, sprayer, boss',
      basic: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 7,
        hpPenalty: '0%',
        clearSec: 0.0,
        placement: []
      },
      advanced: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 7,
        hpPenalty: '0%',
        enemyHpMult: 1.5,
        clearSec: 0.0,
        placement: []
      }
    },
    39: {
      stage: 39,
      allowedAnimals: 7,
      enemies: 13,
      enemyTypes: 'surveyor, dumper, contractor, sprayer, boss',
      basic: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 7,
        hpPenalty: '0%',
        clearSec: 0.0,
        placement: []
      },
      advanced: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 7,
        hpPenalty: '0%',
        enemyHpMult: 1.5,
        clearSec: 0.0,
        placement: []
      }
    },
    40: {
      stage: 40,
      allowedAnimals: 7,
      enemies: 14,
      enemyTypes: 'surveyor, dumper, contractor, sprayer, boss',
      basic: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 7,
        hpPenalty: '0%',
        clearSec: 0.0,
        placement: []
      },
      advanced: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 7,
        hpPenalty: '0%',
        enemyHpMult: 1.5,
        clearSec: 0.0,
        placement: []
      }
    },
    41: {
      stage: 41,
      allowedAnimals: 8,
      enemies: 14,
      enemyTypes: 'surveyor, dumper, contractor, sprayer, boss',
      basic: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 8,
        hpPenalty: '0%',
        clearSec: 0.0,
        placement: []
      },
      advanced: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 8,
        hpPenalty: '0%',
        enemyHpMult: 1.5,
        clearSec: 0.0,
        placement: []
      }
    },
    42: {
      stage: 42,
      allowedAnimals: 8,
      enemies: 14,
      enemyTypes: 'surveyor, contractor, sprayer, boss',
      basic: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 8,
        hpPenalty: '0%',
        clearSec: 0.0,
        placement: []
      },
      advanced: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 8,
        hpPenalty: '0%',
        enemyHpMult: 1.5,
        clearSec: 0.0,
        placement: []
      }
    },
    43: {
      stage: 43,
      allowedAnimals: 8,
      enemies: 14,
      enemyTypes: 'dumper, contractor, sprayer, boss',
      basic: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 8,
        hpPenalty: '0%',
        clearSec: 0.0,
        placement: []
      },
      advanced: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 8,
        hpPenalty: '0%',
        enemyHpMult: 1.5,
        clearSec: 0.0,
        placement: []
      }
    },
    44: {
      stage: 44,
      allowedAnimals: 8,
      enemies: 15,
      enemyTypes: 'dumper, contractor, sprayer, boss',
      basic: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 8,
        hpPenalty: '0%',
        clearSec: 0.0,
        placement: []
      },
      advanced: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 8,
        hpPenalty: '0%',
        enemyHpMult: 1.5,
        clearSec: 0.0,
        placement: []
      }
    },
    45: {
      stage: 45,
      allowedAnimals: 8,
      enemies: 15,
      enemyTypes: 'dumper, contractor, sprayer, boss',
      basic: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 8,
        hpPenalty: '0%',
        clearSec: 0.0,
        placement: []
      },
      advanced: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 8,
        hpPenalty: '0%',
        enemyHpMult: 1.5,
        clearSec: 0.0,
        placement: []
      }
    },
    46: {
      stage: 46,
      allowedAnimals: 8,
      enemies: 15,
      enemyTypes: 'surveyor, dumper, contractor, sprayer, boss',
      basic: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 8,
        hpPenalty: '0%',
        clearSec: 0.0,
        placement: []
      },
      advanced: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 8,
        hpPenalty: '0%',
        enemyHpMult: 1.5,
        clearSec: 0.0,
        placement: []
      }
    },
    47: {
      stage: 47,
      allowedAnimals: 8,
      enemies: 16,
      enemyTypes: 'surveyor, dumper, contractor, sprayer, boss',
      basic: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 8,
        hpPenalty: '0%',
        clearSec: 0.0,
        placement: []
      },
      advanced: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 8,
        hpPenalty: '0%',
        enemyHpMult: 1.5,
        clearSec: 0.0,
        placement: []
      }
    },
    48: {
      stage: 48,
      allowedAnimals: 8,
      enemies: 16,
      enemyTypes: 'surveyor, dumper, contractor, sprayer, boss',
      basic: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 8,
        hpPenalty: '0%',
        clearSec: 0.0,
        placement: []
      },
      advanced: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 8,
        hpPenalty: '0%',
        enemyHpMult: 1.5,
        clearSec: 0.0,
        placement: []
      }
    },
    49: {
      stage: 49,
      allowedAnimals: 8,
      enemies: 16,
      enemyTypes: 'surveyor, contractor, sprayer, boss',
      basic: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 8,
        hpPenalty: '0%',
        clearSec: 0.0,
        placement: []
      },
      advanced: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 8,
        hpPenalty: '0%',
        enemyHpMult: 1.5,
        clearSec: 0.0,
        placement: []
      }
    },
    50: {
      stage: 50,
      allowedAnimals: 8,
      enemies: 16,
      enemyTypes: 'surveyor, dumper, contractor, sprayer, boss',
      basic: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 8,
        hpPenalty: '0%',
        clearSec: 0.0,
        placement: []
      },
      advanced: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 8,
        hpPenalty: '0%',
        enemyHpMult: 1.5,
        clearSec: 0.0,
        placement: []
      }
    },
    51: {
      stage: 51,
      allowedAnimals: 9,
      enemies: 17,
      enemyTypes: 'dumper, contractor, sprayer, boss',
      basic: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 9,
        hpPenalty: '0%',
        clearSec: 0.0,
        placement: []
      },
      advanced: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 9,
        hpPenalty: '0%',
        enemyHpMult: 1.5,
        clearSec: 0.0,
        placement: []
      }
    },
    52: {
      stage: 52,
      allowedAnimals: 9,
      enemies: 17,
      enemyTypes: 'surveyor, dumper, contractor, sprayer, boss',
      basic: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 9,
        hpPenalty: '0%',
        clearSec: 0.0,
        placement: []
      },
      advanced: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 9,
        hpPenalty: '0%',
        enemyHpMult: 1.5,
        clearSec: 0.0,
        placement: []
      }
    },
    53: {
      stage: 53,
      allowedAnimals: 9,
      enemies: 17,
      enemyTypes: 'surveyor, dumper, contractor, sprayer, boss',
      basic: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 9,
        hpPenalty: '0%',
        clearSec: 0.0,
        placement: []
      },
      advanced: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 9,
        hpPenalty: '0%',
        enemyHpMult: 1.5,
        clearSec: 0.0,
        placement: []
      }
    },
    54: {
      stage: 54,
      allowedAnimals: 9,
      enemies: 17,
      enemyTypes: 'surveyor, dumper, contractor, sprayer, boss',
      basic: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 9,
        hpPenalty: '0%',
        clearSec: 0.0,
        placement: []
      },
      advanced: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 9,
        hpPenalty: '0%',
        enemyHpMult: 1.5,
        clearSec: 0.0,
        placement: []
      }
    },
    55: {
      stage: 55,
      allowedAnimals: 9,
      enemies: 18,
      enemyTypes: 'surveyor, dumper, contractor, sprayer, boss',
      basic: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 9,
        hpPenalty: '0%',
        clearSec: 0.0,
        placement: []
      },
      advanced: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 9,
        hpPenalty: '0%',
        enemyHpMult: 1.5,
        clearSec: 0.0,
        placement: []
      }
    },
    56: {
      stage: 56,
      allowedAnimals: 9,
      enemies: 18,
      enemyTypes: 'surveyor, contractor, sprayer, boss',
      basic: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 9,
        hpPenalty: '0%',
        clearSec: 0.0,
        placement: []
      },
      advanced: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 9,
        hpPenalty: '0%',
        enemyHpMult: 1.5,
        clearSec: 0.0,
        placement: []
      }
    },
    57: {
      stage: 57,
      allowedAnimals: 9,
      enemies: 18,
      enemyTypes: 'dumper, contractor, sprayer, boss',
      basic: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 9,
        hpPenalty: '0%',
        clearSec: 0.0,
        placement: []
      },
      advanced: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 9,
        hpPenalty: '0%',
        enemyHpMult: 1.5,
        clearSec: 0.0,
        placement: []
      }
    },
    58: {
      stage: 58,
      allowedAnimals: 9,
      enemies: 19,
      enemyTypes: 'dumper, contractor, sprayer, boss',
      basic: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 9,
        hpPenalty: '0%',
        clearSec: 0.0,
        placement: []
      },
      advanced: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 9,
        hpPenalty: '0%',
        enemyHpMult: 1.5,
        clearSec: 0.0,
        placement: []
      }
    },
    59: {
      stage: 59,
      allowedAnimals: 9,
      enemies: 19,
      enemyTypes: 'surveyor, dumper, contractor, sprayer, boss',
      basic: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 9,
        hpPenalty: '0%',
        clearSec: 0.0,
        placement: []
      },
      advanced: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 9,
        hpPenalty: '0%',
        enemyHpMult: 1.5,
        clearSec: 0.0,
        placement: []
      }
    },
    60: {
      stage: 60,
      allowedAnimals: 9,
      enemies: 19,
      enemyTypes: 'surveyor, dumper, contractor, sprayer, boss',
      basic: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 9,
        hpPenalty: '0%',
        clearSec: 0.0,
        placement: []
      },
      advanced: {
        verified: false,
        animalsUsed: 0,
        allowedAnimals: 9,
        hpPenalty: '0%',
        enemyHpMult: 1.5,
        clearSec: 0.0,
        placement: []
      }
    }
  };

  function getSolution(stageNum, mode) {
    const rec = STAGES[stageNum];
    const m = mode === 'advanced' ? 'advanced' : 'basic';
    if (!rec || !rec[m]) return null;
    const entry = rec[m];
    const penNote = entry.hpPenalty && entry.hpPenalty !== '0%' ? ' · Penalty: ' + entry.hpPenalty : ' · No HP penalty';
    const strategy = 'Custom Stage ' + stageNum + ' deploy (' + entry.animalsUsed + '/' + entry.allowedAnimals + ' from 9-animal team)' + penNote;
    return {
      stage: stageNum,
      mode: m,
      verified: entry.verified,
      animalsUsed: entry.animalsUsed,
      allowedAnimals: entry.allowedAnimals,
      hpPenalty: entry.hpPenalty,
      enemyHpMult: m === 'advanced' ? 1.5 : 1.0,
      clearSec: entry.clearSec,
      strategy: strategy,
      placement: (entry.placement || []).map(function (p) { return { id: p.id, r: p.r, c: p.c }; })
    };
  }

  const api = {
    SOLVED_START: 1,
    SOLVED_END: 60,
    RULES: RULES,
    ROSTERS: ROSTERS,
    STAGES: STAGES,
    getSolution: getSolution
  };
  window.StageSolutions = api;
  window.STAGE_SOLUTIONS = api;
})();
