export const ATTACK_DB = [
  { id: 'broadsword',  cat: 'Slashers', name: 'Iron Broadsword', desc: 'Wide front arc, low damage, steady pushback.', dmg: 15, cd: 0.85, range: 48, type: 'melee', kb: 68, color: '#94a3b8', img: 'card/weapon/img/broadsword.jpeg' },
  { id: 'lightsaber',  cat: 'Slashers', name: 'Light Saber', desc: 'Fast plasma slash, ignores 30% DR + brief burn & light push.', dmg: 14, cd: 0.75, range: 50, type: 'melee', kb: 45, pierceDr: 0.30, burn: 1.5, color: '#38bdf8', img: 'card/weapon/img/lightsaber.jpeg' },
  { id: 'cleavers',    cat: 'Slashers', name: 'Twin Cleavers', desc: 'Rapid double-swing, low damage, crisp nudge pushback.', dmg: 10, cd: 0.55, range: 40, type: 'melee', kb: 38, color: '#cbd5e1', img: 'card/weapon/img/cleavers.jpeg' },
  { id: 'spindrill',   cat: 'Piercers', name: 'Spin Drill', desc: 'Quick drill poke; +35% vs stationary/curled targets + pushback.', dmg: 13, cd: 0.65, range: 44, type: 'melee', kb: 42, bonusStill: 1.35, color: '#f59e0b', img: 'card/weapon/img/spindrill.jpeg' },
  { id: 'harpoon',     cat: 'Piercers', name: 'Harpoon Lance', desc: 'Long-reach thrust with light pushback.', dmg: 12, cd: 0.80, range: 64, type: 'melee', kb: 45, color: '#ec4899', img: 'card/weapon/img/harpoon.jpeg' },
  { id: 'bubblerifle', cat: 'Blasters', name: 'Bubble Rifle', desc: 'Rapid light bubbles with gentle pushback.', dmg: 10, cd: 0.65, range: 175, type: 'ranged', projSpeed: 230, kb: 55, color: '#38bdf8', img: 'card/weapon/img/bubblerifle.jpeg' },
  { id: 'inkcannon',   cat: 'Blasters', name: 'Ink Cannon', desc: 'Low-dmg ink glob that scrambles steering (1.5s) + small push.', dmg: 9, cd: 0.80, range: 165, type: 'ranged', projSpeed: 165, kb: 40, scramble: 1.5, color: '#312e81', img: 'card/weapon/img/inkcannon.jpeg' }
];
