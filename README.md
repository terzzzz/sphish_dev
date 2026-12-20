# Animals vs. Tycoons — Defend our Habitat (`sphish_dev`)
A 2.5D Plants-vs-Zombies-style habitat defense strategy game where 23 wild animal species across 6 families defend the countryside against encroaching land developers (Tycoons) across 100 escalating stages.

## Project Structure
- **`index.html`**: Main playable game with pre-game loading bar, Basic/Advanced mode selection intro screen, 5×9 perspective meadow diorama, 60Hz deterministic simulation, Tycoon Field Guide tab, Stage 100 Congratulations celebration screen, and Defeat thank-you overlay.
- **`js/habitat_art.js`**: Self-contained Canvas 2D full-body living character art engine (A2) rendering all 23 animal species and 5 Tycoon classes with zero external sprite dependencies.
- **`js/puzzle_builder.js`**: 100-stage Campaign Generator & Puzzle Builder (`Stage 1`–`Stage 100` + `Sandbox Lab`) scaling smoothly from 3 enemies at Stage 1 to 30 enemies at Stage 100, with custom wave editing, `localStorage` persistence, JSON export/import, and copyable JS snippets.
- **`assets/intro_bg.jpg`**: Text-free key art background for the intro / mode select screen.
- **`assets/victory_bg.jpg`**: Text-free celebratory victory illustration for beating Stage 100.
- **`music/duringplay.mp3`**: Background music looped during active simulation (with top-bar mute toggle).

*(Legacy fish-bowl prototype files were archived to `../tmp/` outside the repository.)*

## Game Modes & Campaign Rules
- **🌿 Basic Mode**: Pick at most **4 distinct species** from the **6 Common animals** (`Common Chameleon`, `Common Mantis`, `Common Hedgehog`, `Common Bee Hive`, `Common Ox`, `Common Pangolin`), with **at most 7 animals total**.
- **⚡ Advanced Mode**: Pick at most **4 distinct species** from **all 23 species** (including specialized species), with **at most 7 animals total**.
- **100 Progressive Stages**:
  - **Stages 1–50 (Fixed Placement)**: Your Stage 1 squad placement stays locked across Stages 1–50 as waves scale from 3 to 16 Tycoons.
  - **Stages 51–100 (Tactical Redeploy)**: Formation editing unlocks so you can adapt your 4-species / 7-animal team against escalating waves up to **30 Tycoons at Stage 100**.
  - **Ending Screens**: Beating Stage 100 triggers the full-screen **Congratulations — Habitat Saved!** screen showing the animals KO'ing all the Tycoons; defeat on any stage thanks the player for playing and offers instant retry or Stage 1 team rebuild.

## Human (Tycoon) Enemies
- **Surveyor** (3 HP) — Steady scout with blueprints; basic melee.
- **Contractor** (6 HP) — Fast bruiser in high-vis vest swinging a crowbar.
- **Litter Dumper** (5 HP) — Plants `SOLD` signs across the meadow as it walks.
- **Sprayer** (4 HP) — Ranged chemical sprayer (`2×` vs. Insects + toxin DoT).
- **Foreman** (10 HP) — Armored boss carrying a bulldozer bumper shield.

## Development Log
- **16/11/26**: Game idea, define how to play, creating cards category, adding new animals behavior to base pile.
- **17/11**: Confirm more animal species.
- **18/12**: Redesign the game's direction for more possibilities (shifted toward 2.5D PvZ-style habitat defense).
- **19/12**: Retitled to **Animals vs. Tycoons — Defend our Habitat**; added pre-game loading bar & text-free intro screen (`assets/intro_bg.jpg`); upgraded 2.5D terrain, directional ground shadows, Tycoon sprites, and combat VFX.
- **20/12**: Integrated A2 full-body character art engine (`js/habitat_art.js`), added **Basic & Advanced Modes** (≤4 species, ≤7 animals), expanded campaign to **100 progressive stages** (3 → 30 enemies) with **fixed placement for Stages 1–50**, added **Stage 100 Congratulations** (`assets/victory_bg.jpg`) and **Defeat thank-you** screens, integrated looping simulation music (`music/duringplay.mp3`), and archived unused prototype files to `../tmp/`.
