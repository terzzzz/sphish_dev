export const ATTACK_DB = [
  { id: 'broadsword',  cat: 'Slashers', name: 'Iron Broadsword', desc: 'Wide front arc, heavy knockback push.', dmg: 38, cd: 1.7, range: 46, type: 'melee', kb: 120, color: '#94a3b8', img: 'card/weapon/img/broadsword.jpeg' },
  { id: 'lightsaber',  cat: 'Slashers', name: 'Light Saber', desc: 'Wide arc, ignores 30% DR + 2s plasma burn.', dmg: 34, cd: 1.5, range: 48, type: 'melee', kb: 45, pierceDr: 0.30, burn: 2.0, color: '#38bdf8', img: 'card/weapon/img/lightsaber.jpeg' },
  { id: 'cleavers',    cat: 'Slashers', name: 'Twin Cleavers', desc: '+35% swing speed, narrower arc, low knockback.', dmg: 24, cd: 1.0, range: 38, type: 'melee', kb: 25, color: '#cbd5e1', img: 'card/weapon/img/cleavers.jpeg' },
  { id: 'spindrill',   cat: 'Piercers', name: 'Spin Drill', desc: 'Fast thrust; +40% bonus dmg vs stationary/curled targets.', dmg: 30, cd: 1.2, range: 42, type: 'melee', kb: 35, bonusStill: 1.4, color: '#f59e0b', img: 'card/weapon/img/spindrill.jpeg' },
  { id: 'harpoon',     cat: 'Piercers', name: 'Harpoon Lance', desc: 'Long thrust that pulls target slightly inward.', dmg: 28, cd: 1.5, range: 64, type: 'melee', kb: -95, color: '#ec4899', img: 'card/weapon/img/harpoon.jpeg' },
  { id: 'bubblerifle', cat: 'Blasters', name: 'Bubble Rifle', desc: 'Ranged fast bubbles with pushback.', dmg: 24, cd: 1.35, range: 175, type: 'ranged', projSpeed: 230, kb: 75, color: '#38bdf8', img: 'card/weapon/img/bubblerifle.jpeg' },
  { id: 'inkcannon',   cat: 'Blasters', name: 'Ink Cannon', desc: 'Slower ink glob that scrambles target steering for 1.5s.', dmg: 22, cd: 1.7, range: 165, type: 'ranged', projSpeed: 165, kb: 20, scramble: 1.5, color: '#312e81', img: 'card/weapon/img/inkcannon.jpeg' }
];
