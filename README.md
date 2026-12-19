# Animals vs. Tycoons — Defend our Habitat (`sphish_dev`)
A 2.5D Plants-vs-Zombies-style habitat defense puzzle game where 23 wild animal species across 6 families defend the countryside against encroaching land developers (Tycoons).

## Current Game Structure
- **`index.html`**: Main standalone game (`Animals vs. Tycoons`) with pre-game loading bar, editable HTML intro screen, 5×9 perspective meadow diorama, 60Hz deterministic simulation, 4-frame expression sprite slicer, directional shadows, Tycoon Field Guide tab, and looping simulation music.
- **`js/puzzle_builder.js`**: 50-stage Puzzle Builder module (`Stage 1`–`Stage 50` + `Sandbox Lab`) with human wave composer, per-species animal budget controls, live testing, `localStorage` persistence, JSON export/import, and copyable JS snippets.
- **`assets/intro_bg.jpg`**: Text-free key art background for the intro screen.
- **`music/duringplay.mp3`**: Background music looped during active puzzle simulation (with top-bar mute toggle).

## Active Media Assets
- **Intro Artwork**: `assets/intro_bg.jpg`
- **Simulation Music**: `music/duringplay.mp3`
- **Wired Animal Sprite Sheets** (auto-sliced into 4 expressions: Calm, Angry/Attack, Hurt/Flinch, Dizzy/Critical; outer white backgrounds removed via border flood-fill):
  - **Giant Asian Mantis**: `card/animal/base/mantis/img/Giant_Asian_Mantis.jpeg`
  - **Common Mantis**: `card/animal/base/mantis/img/Eastern_Treerunner_Mantis.jpeg`
  - **Common Hedgehog**: `card/animal/base/hedgehog/img/African_Pygmy_Hedgehog.jpeg`

## Human (Tycoon) Enemies
- **Surveyor** (3 HP) — Steady scout with blueprints; basic melee.
- **Contractor** (6 HP) — Fast bruiser in high-vis vest swinging a crowbar.
- **Litter Dumper** (5 HP) — Plants `SOLD` signs across the meadow as it walks.
- **Sprayer** (4 HP) — Ranged chemical sprayer (`2×` vs. Insects + toxin DoT).
- **Foreman** (10 HP) — Armored boss carrying a bulldozer bumper shield.

## Planned / Legacy Asset `.jpeg` Paths (Drop Images Here Later)
Pure white backgrounds are automatically keyed out on load.

### Animals (`card/animal/base/<animal>/img/<Species>.jpeg`)
- **Mantis**: `card/animal/base/mantis/img/Giant_Asian_Mantis.jpeg`, `Eastern_Treerunner_Mantis.jpeg`
- **Crocodile**: `card/animal/base/crocodile/img/Saltwater_Crocodile.jpeg`, `Gharial.jpeg`
- **Deer**: `card/animal/base/deer/img/Mouse_Deer.jpeg`, `Red_Deer.jpeg`, `Moose.jpeg`
- **Hedgehog**: `card/animal/base/hedgehog/img/Desert_Hedgehog.jpeg`, `African_Pygmy_Hedgehog.jpeg`, `Brandts_Hedgehog.jpeg`
- **Pufferfish**: `card/animal/base/pufferfish/img/Japanese_Pufferfish.jpeg`, `Porcupinefish.jpeg`, `Mbu_Puffer.jpeg`
- **Bee**: `card/animal/base/bee/img/Bumblebee.jpeg`, `Vulture_Bee.jpeg`, `Japanese_Honeybee.jpeg`
- **Dog**: `card/animal/base/dog/img/African_Wild_Dog.jpeg`, `Gray_Wolf.jpeg`, `German_Shepherd.jpeg`, `Shiba_Inu.jpeg`, `Border_Collie.jpeg`
- **Snake**: `card/animal/base/snake/img/King_Cobra.jpeg`, `Green_Anaconda.jpeg`
- **Shark**: `card/animal/base/shark/img/Great_White_Shark.jpeg`, `Hammerhead_Shark.jpeg`
- **Ox**: `card/animal/base/ox/img/Water_Buffalo.jpeg`, `Highland_Ox.jpeg`

### Weapons (`card/weapon/img/<id>.jpeg`)
`broadsword.jpeg`, `lightsaber.jpeg`, `cleavers.jpeg`, `spindrill.jpeg`, `harpoon.jpeg`, `bubblerifle.jpeg`, `inkcannon.jpeg`

### Shields (`card/shield/img/<id>.jpeg`)
`ice.jpeg`, `fwd_warp.jpeg`, `bwd_warp.jpeg`, `rubber.jpeg`

### Instincts (`card/instinct/img/<id>.jpeg`)
`mantis.jpeg`, `crocodile.jpeg`, `deer.jpeg`, `hedgehog.jpeg`, `pufferfish.jpeg`, `bee.jpeg`, `dog.jpeg`, `snake.jpeg`, `shark.jpeg`, `ox.jpeg`

## Development Log
- **16/11/26**: Game idea, define how to play, creating cards category, adding new animals behavior to base pile.
- **17/11**: Confirm more animal species.
- **18/12**: Redesign the game's direction for more possibilities (shifted toward 2.5D PvZ-style habitat defense).
- **19/12**: Retitled to **Animals vs. Tycoons — Defend our Habitat**; added pre-game loading bar & text-free intro screen (`assets/intro_bg.jpg`); upgraded 2.5D terrain, directional ground shadows, Tycoon sprites, and combat VFX; wired 4-frame expression sprite sheet slicing for Mantis & Hedgehog JPEGs.
- **20/12**: Added **50-stage Puzzle Builder** (`js/puzzle_builder.js`) with JSON export/import and **Save as Stage X**, **Tycoons (5)** Field Guide tab with behaviors & counters, simplified stage labels to `Stage 1`–`Stage 50` (removed stage names), and integrated looping simulation music (`music/duringplay.mp3`) with mute toggle.

