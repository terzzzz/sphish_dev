// File: js/engine/ui/hud.js
// Summary: Arena HUD controller (SETUP, COUNTDOWN, FIGHT, FINISHED), dynamic team roster chips
//          for free deployment (1v1..8v8), Warrior Builder inputs, and live battle log.

import { MAX_SPHISH_PER_TEAM } from '../combat.js';

const PAINT_SWATCHES = [
  '#65a30d', '#10b981', '#06b6d4', '#3b82f6', '#6366f1', '#a855f7',
  '#ec4899', '#f43f5e', '#f97316', '#eab308', '#78716c', '#1e293b'
];

let lastSlotSignature = '';

export function addLog(msg, colorClass = 'text-slate-600') {
  const logEl = document.getElementById('eventLog');
  if (!logEl) return;
  const div = document.createElement('div');
  div.className = colorClass;
  div.textContent = msg;
  logEl.prepend(div);
  while (logEl.children.length > 40) logEl.removeChild(logEl.lastChild);
}

function renderTeamRosterChips(containerId, team, list, selectedId, onSelect) {
  const el = document.getElementById(containerId);
  if (!el) return;
  el.innerHTML = '';

  if (list.length === 0) {
    const empty = document.createElement('span');
    empty.className = 'text-xs text-slate-400 italic';
    empty.textContent = 'None deployed';
    el.appendChild(empty);
    return;
  }

  list.forEach((w, idx) => {
    const btn = document.createElement('button');
    const isSel = w.id === selectedId;
    btn.textContent = `#${idx + 1} ${w.species.animal}`;
    if (team === 'B') {
      btn.className = isSel
        ? 'px-2 py-1 rounded-lg text-xs font-bold bg-rose-600 text-white border border-rose-700 shadow-sm'
        : 'px-2 py-1 rounded-lg text-xs font-bold bg-white text-rose-800 border border-rose-300 hover:bg-rose-50';
    } else {
      btn.className = isSel
        ? 'px-2 py-1 rounded-lg text-xs font-bold bg-blue-600 text-white border border-blue-700 shadow-sm'
        : 'px-2 py-1 rounded-lg text-xs font-bold bg-white text-blue-800 border border-blue-300 hover:bg-blue-50';
    }
    btn.addEventListener('click', () => onSelect(w));
    el.appendChild(btn);
  });
}

export function updateHUD(state) {
  const teamA = state.creatures.filter(c => c.team === 'A');
  const teamB = state.creatures.filter(c => c.team === 'B');

  const scoreA = document.getElementById('scoreA');
  const hpA = document.getElementById('hpA');
  const scoreB = document.getElementById('scoreB');
  const hpB = document.getElementById('hpB');
  if (scoreA) scoreA.textContent = teamA.length;
  if (hpA) hpA.textContent = `(${Math.round(teamA.reduce((s, c) => s + c.hp, 0))} HP)`;
  if (scoreB) scoreB.textContent = teamB.length;
  if (hpB) hpB.textContent = `(${Math.round(teamB.reduce((s, c) => s + c.hp, 0))} HP)`;

  const badge = document.getElementById('phaseBadge');
  const setupPanel = document.getElementById('setupPanel');
  const hint = document.getElementById('tankModeHint');
  const btnSpawn = document.getElementById('btnSpawn');

  if (state.phase === 'SETUP') {
    if (badge) {
      badge.className = 'px-3 py-1 rounded-full text-xs sm:text-sm font-extrabold bg-emerald-100 text-emerald-800';
      badge.textContent = `🎯 Free Deployment — Blue ${teamA.length} vs Red ${teamB.length}`;
    }
    if (setupPanel) setupPanel.classList.remove('hidden');
    if (hint) hint.textContent = 'Drag warriors inside their half • Click any warrior to edit';

    const activeCount = state.selectedTeam === 'A' ? teamA.length : teamB.length;
    const sideLabel = state.selectedTeam === 'A' ? 'Left (Blue)' : 'Right (Red)';
    if (btnSpawn) {
      btnSpawn.textContent = activeCount >= MAX_SPHISH_PER_TEAM
        ? `✅ Team ${state.selectedTeam} Full (${MAX_SPHISH_PER_TEAM}/${MAX_SPHISH_PER_TEAM})`
        : `➕ Deploy Team ${state.selectedTeam} #${activeCount + 1} (${sideLabel})`;
      btnSpawn.disabled = activeCount >= MAX_SPHISH_PER_TEAM;
    }

    const sig = `${state.selectedFishId}|A:${teamA.map(c => c.id + c.species.animal).join(',')}|B:${teamB.map(c => c.id + c.species.animal).join(',')}`;
    if (sig !== lastSlotSignature) {
      lastSlotSignature = sig;
      const selectHandler = (w) => {
        state.selectedFishId = w.id;
        window.__arenaSyncBuilder?.(w);
      };
      renderTeamRosterChips('teamASlots', 'A', teamA, state.selectedFishId, selectHandler);
      renderTeamRosterChips('teamBSlots', 'B', teamB, state.selectedFishId, selectHandler);
    }

    const btnCreateA = document.getElementById('btnCreateTeamA');
    if (btnCreateA) {
      btnCreateA.textContent = teamA.length >= MAX_SPHISH_PER_TEAM ? `✅ Blue Full` : `➕ Add Blue (${teamA.length})`;
      btnCreateA.disabled = teamA.length >= MAX_SPHISH_PER_TEAM;
    }

    const btnCreateB = document.getElementById('btnCreateTeamB');
    if (btnCreateB) {
      btnCreateB.textContent = teamB.length >= MAX_SPHISH_PER_TEAM ? `✅ Red Full` : `➕ Add Red (${teamB.length})`;
      btnCreateB.disabled = teamB.length >= MAX_SPHISH_PER_TEAM;
    }

    const btnStart = document.getElementById('btnStartMatch');
    if (btnStart) btnStart.disabled = teamA.length === 0 || teamB.length === 0;
  } else {
    if (setupPanel) setupPanel.classList.add('hidden');
    if (btnSpawn) {
      btnSpawn.textContent = '⚔️ Battle in Progress';
      btnSpawn.disabled = true;
    }
    if (hint) hint.textContent = 'Battle runs until one team is eliminated';

    if (badge) {
      if (state.phase === 'COUNTDOWN') {
        badge.className = 'px-3 py-1 rounded-full text-xs sm:text-sm font-extrabold bg-amber-100 text-amber-800';
        badge.textContent = `🔔 Starting in ${Math.max(1, Math.ceil(state.countdownTimer))}...`;
      } else if (state.phase === 'FIGHT') {
        badge.className = 'px-3 py-1 rounded-full text-xs sm:text-sm font-extrabold bg-rose-100 text-rose-700';
        badge.textContent = `⚔️ FIGHT! — ${state.elapsed.toFixed(1)}s`;
      } else {
        badge.className = 'px-3 py-1 rounded-full text-xs sm:text-sm font-extrabold bg-indigo-100 text-indigo-800';
        badge.textContent = '🏆 Match Complete';
      }
    }
  }
}

export function initUI(state, dbs, actions) {
  const { speciesDB, instinctDB, attackDB, defenseDB } = dbs;
  const selAnim = document.getElementById('selectAnimal');
  const selSp = document.getElementById('selectSpecies');

  // Put land warriors first in the dropdown
  const allAnimals = [...new Set(speciesDB.map(s => s.animal))];
  const priorityOrder = ['Mantis', 'Hedgehog', 'Deer', 'Crocodile', 'Ox', 'Dog', 'Snake', 'Bee', 'Pufferfish', 'Shark'];
  const animals = allAnimals.sort((a, b) => {
    const ia = priorityOrder.indexOf(a);
    const ib = priorityOrder.indexOf(b);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });

  if (selAnim) {
    selAnim.innerHTML = '';
    for (const anim of animals) {
      const inst = instinctDB.find(i => i.id === anim.toLowerCase());
      const opt = document.createElement('option');
      opt.value = anim;
      opt.textContent = inst ? `${inst.icon} ${anim}` : anim;
      selAnim.appendChild(opt);
    }
  }

  function populateSpeciesForAnimal(animal) {
    if (!selSp) return;
    selSp.innerHTML = '';
    const list = speciesDB.filter(s => s.animal === animal);
    list.forEach(sp => {
      const opt = document.createElement('option');
      opt.value = sp.id;
      opt.textContent = sp.name;
      selSp.appendChild(opt);
    });
  }

  if (animals.length > 0) populateSpeciesForAnimal(animals[0]);

  function getCurrentInstinctId() {
    const sp = speciesDB.find(s => s.id === selSp?.value) || speciesDB[0];
    const anim = sp?.animal || selAnim?.value || '';
    const match = instinctDB.find(i => i.id === anim.toLowerCase());
    return match ? match.id : 'natural';
  }

  const swContainer = document.getElementById('swatchContainer');
  if (swContainer) {
    swContainer.innerHTML = '';
    PAINT_SWATCHES.forEach(hex => {
      const btn = document.createElement('button');
      btn.className = 'swatch-btn';
      btn.dataset.color = hex;
      btn.style.backgroundColor = hex;
      btn.addEventListener('click', () => {
        state.selectedColor = hex;
        syncSwatchHighlight(hex);
        applyBuilderToSelectedFish();
      });
      swContainer.appendChild(btn);
    });
  }

  function syncSwatchHighlight(hex) {
    document.querySelectorAll('.swatch-btn').forEach(b => {
      b.classList.toggle('active', !!hex && b.dataset.color === hex);
    });
  }

  function refreshCardDescriptions() {
    const sp = speciesDB.find(s => s.id === selSp?.value) || speciesDB[0];
    const anim = sp?.animal || selAnim?.value || '';
    const inst = instinctDB.find(i => i.id === anim.toLowerCase()) || instinctDB[0];

    const animInfoEl = document.getElementById('animalInfo');
    const spInfoEl = document.getElementById('speciesInfo');
    if (!sp) {
      if (animInfoEl) animInfoEl.textContent = '';
      if (spInfoEl) spInfoEl.textContent = 'No species loaded — check Console for missing module files.';
      return;
    }

    if (animInfoEl && inst) {
      animInfoEl.textContent = `${inst.icon} ${inst.name}`;
    }

    if (spInfoEl) {
      const drPct = Math.round((sp.dr || 0) * 100);
      spInfoEl.innerHTML =
        `<div class="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10px] font-bold text-slate-500 mb-1 pb-1 border-b border-slate-200/70">` +
          `<span>⚡ Spd ${sp.speed}</span>` +
          `<span>⚔️ Atk ${sp.biteDmg}</span>` +
          `<span>🛡️ DR ${drPct}%</span>` +
          `<span>📏 Size ${sp.radius}</span>` +
        `</div>` +
        `<div><strong class="text-slate-700">Trait:</strong> ${sp.minor || sp.minorDesc || sp.major || ''}</div>`;
    }
  }

  function getSelectedSetupFish() {
    if (state.phase !== 'SETUP' || !state.selectedFishId) return null;
    return state.creatures.find(c => c.id === state.selectedFishId) || null;
  }

  function updateEditingBanner(fish) {
    const banner = document.getElementById('editingBanner');
    const bannerText = document.getElementById('editingBannerText');
    if (!banner || !bannerText) return;
    if (!fish || state.phase !== 'SETUP') {
      banner.classList.add('hidden');
      return;
    }
    const teamList = state.creatures.filter(c => c.team === fish.team);
    const slotNum = teamList.findIndex(c => c.id === fish.id) + 1;
    const isB = fish.team === 'B';
    banner.className = isB
      ? 'rounded-xl bg-rose-50 border border-rose-200 px-2.5 py-1.5 flex items-center justify-between gap-2'
      : 'rounded-xl bg-blue-50 border border-blue-200 px-2.5 py-1.5 flex items-center justify-between gap-2';
    bannerText.className = isB ? 'text-[11px] font-bold text-rose-800' : 'text-[11px] font-bold text-blue-800';
    bannerText.textContent = `${isB ? '🔴' : '🔵'} Editing Team ${fish.team} #${slotNum || '?'} (${fish.species.name})`;
  }

  function applyBuilderToSelectedFish() {
    const fish = getSelectedSetupFish();
    if (!fish) return;
    actions.updateSphishConfig(fish, {
      speciesId: selSp?.value,
      instinctId: getCurrentInstinctId(),
      attackId: attackDB[0]?.id,
      defenseId: defenseDB[0]?.id,
      color: state.selectedColor
    });
    updateEditingBanner(fish);
  }

  const btnA = document.getElementById('btnTeamA');
  const btnB = document.getElementById('btnTeamB');
  function setBuilderTeam(team) {
    state.selectedTeam = team;
    if (!btnA || !btnB) return;
    if (team === 'A') {
      btnA.className = 'py-1.5 rounded-lg text-xs font-bold bg-blue-500 text-white shadow-sm';
      btnB.className = 'py-1.5 rounded-lg text-xs font-bold text-slate-600 hover:bg-white';
    } else {
      btnB.className = 'py-1.5 rounded-lg text-xs font-bold bg-rose-500 text-white shadow-sm';
      btnA.className = 'py-1.5 rounded-lg text-xs font-bold text-slate-600 hover:bg-white';
    }
  }

  function syncBuilderFromFish(fish) {
    updateEditingBanner(fish);
    if (!fish || state.phase !== 'SETUP') return;

    setBuilderTeam(fish.team);
    if (selAnim) selAnim.value = fish.species.animal;
    populateSpeciesForAnimal(fish.species.animal);
    if (selSp) selSp.value = fish.species.id;

    const isCustomSwatch = PAINT_SWATCHES.includes(fish.color);
    state.selectedColor = isCustomSwatch ? fish.color : null;
    syncSwatchHighlight(state.selectedColor);
    refreshCardDescriptions();
  }

  window.__arenaSyncBuilder = syncBuilderFromFish;

  selAnim?.addEventListener('change', () => {
    populateSpeciesForAnimal(selAnim.value);
    refreshCardDescriptions();
    applyBuilderToSelectedFish();
  });
  selSp?.addEventListener('change', () => {
    refreshCardDescriptions();
    applyBuilderToSelectedFish();
  });
  refreshCardDescriptions();

  document.getElementById('btnDefaultColor')?.addEventListener('click', () => {
    state.selectedColor = null;
    syncSwatchHighlight(null);
    applyBuilderToSelectedFish();
  });
  document.getElementById('btnDeselectFish')?.addEventListener('click', () => {
    state.selectedFishId = null;
    syncBuilderFromFish(null);
  });
  document.getElementById('btnRemoveSelectedFish')?.addEventListener('click', () => {
    actions.removeSelectedSetupFish();
    syncBuilderFromFish(null);
  });

  btnA?.addEventListener('click', () => setBuilderTeam('A'));
  btnB?.addEventListener('click', () => setBuilderTeam('B'));

  function deployCurrentBuilder(teamOverride) {
    if (state.phase !== 'SETUP') return;
    const team = teamOverride || state.selectedTeam;
    const c = actions.createSetupFish(team, {
      speciesId: selSp?.value,
      instinctId: getCurrentInstinctId(),
      color: state.selectedColor
    });
    if (c) syncBuilderFromFish(c);
  }

  document.getElementById('btnSpawn')?.addEventListener('click', () => deployCurrentBuilder());
  document.getElementById('btnCreateTeamA')?.addEventListener('click', () => deployCurrentBuilder('A'));
  document.getElementById('btnCreateTeamB')?.addEventListener('click', () => deployCurrentBuilder('B'));

  document.getElementById('btnQuickFillA')?.addEventListener('click', () => {
    const created = actions.quickFillSetup('A', 3);
    if (created) syncBuilderFromFish(created);
  });
  document.getElementById('btnQuickFillB')?.addEventListener('click', () => {
    const created = actions.quickFillSetup('B', 3);
    if (created) syncBuilderFromFish(created);
  });

  document.getElementById('btnStartMatch')?.addEventListener('click', () => {
    syncBuilderFromFish(null);
    actions.startBattleFromSetup();
  });

  document.getElementById('btnRandomize')?.addEventListener('click', () => {
    if (!speciesDB.length) return;
    const randSp = speciesDB[Math.floor(Math.random() * speciesDB.length)];
    if (selAnim) selAnim.value = randSp.animal;
    populateSpeciesForAnimal(randSp.animal);
    if (selSp) selSp.value = randSp.id;
    state.selectedColor = null;
    syncSwatchHighlight(null);
    refreshCardDescriptions();
    applyBuilderToSelectedFish();
  });

  document.querySelectorAll('.speed-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.speedMult = Number(btn.dataset.speed);
      document.querySelectorAll('.speed-btn').forEach(b => b.className = 'speed-btn px-2 py-1 rounded-lg text-slate-600 hover:bg-white');
      btn.className = 'speed-btn px-2 py-1 rounded-lg bg-white text-emerald-700 shadow-sm';
    });
  });

  document.getElementById('btnPause')?.addEventListener('click', () => {
    state.paused = !state.paused;
    const p = document.getElementById('btnPause');
    if (p) p.textContent = state.paused ? '▶ Resume' : '⏸ Pause';
  });

  const resetHandler = () => {
    syncBuilderFromFish(null);
    actions.enterSetupMode();
  };
  document.getElementById('btnReset')?.addEventListener('click', resetHandler);
  document.getElementById('btnStartSetup')?.addEventListener('click', resetHandler);
  document.getElementById('btnRematchSetup')?.addEventListener('click', resetHandler);

  const duelHandler = () => {
    syncBuilderFromFish(null);
    actions.loadQuietTankPreset();
  };
  document.getElementById('btnPresetQuiet')?.addEventListener('click', duelHandler);
  document.getElementById('btnRematchQuiet')?.addEventListener('click', duelHandler);

  const randHandler = () => {
    syncBuilderFromFish(null);
    actions.loadRandom3v3Preset();
  };
  document.getElementById('btnPresetRandom')?.addEventListener('click', randHandler);
  document.getElementById('btnRematchRandom')?.addEventListener('click', randHandler);

  return { syncBuilderFromFish, applyBuilderToSelectedFish };
}
