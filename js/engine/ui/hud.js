// File: js/engine/ui/hud.js
// Summary: Controls HUD scores/phase badges (SETUP, DRAINING, DRY_REGULATION, SUDDEN_DEATH),
//          Sphish Builder inputs, and live event log.

const PAINT_SWATCHES = [
  '#65a30d', '#10b981', '#06b6d4', '#3b82f6', '#6366f1', '#a855f7',
  '#ec4899', '#f43f5e', '#f97316', '#eab308', '#78716c', '#1e293b'
];

export function addLog(msg, colorClass = 'text-slate-600') {
  const logEl = document.getElementById('eventLog');
  const div = document.createElement('div');
  div.className = colorClass;
  div.textContent = msg;
  logEl.prepend(div);
  while (logEl.children.length > 40) logEl.removeChild(logEl.lastChild);
}

export function updateHUD(state) {
  const teamA = state.creatures.filter(c => c.team === 'A');
  const teamB = state.creatures.filter(c => c.team === 'B');

  document.getElementById('scoreA').textContent = teamA.length;
  document.getElementById('hpA').textContent = `(${Math.round(teamA.reduce((s, c) => s + c.hp, 0))} HP)`;
  document.getElementById('scoreB').textContent = teamB.length;
  document.getElementById('hpB').textContent = `(${Math.round(teamB.reduce((s, c) => s + c.hp, 0))} HP)`;

  const badge = document.getElementById('phaseBadge');
  const setupPanel = document.getElementById('setupPanel');
  const hint = document.getElementById('tankModeHint');
  const btnSpawn = document.getElementById('btnSpawn');

  if (state.phase === 'SETUP') {
    badge.className = 'px-3 py-1 rounded-full text-xs sm:text-sm font-extrabold bg-sky-100 text-sky-800';
    badge.textContent = `🎯 Setup Mode — Blue ${teamA.length}/3 vs Red ${teamB.length}/3`;
    setupPanel.classList.remove('hidden');
    hint.textContent = 'Drag fish inside their zone • Click any fish to edit Traits, Instinct & Color';

    const activeCount = state.selectedTeam === 'A' ? teamA.length : teamB.length;
    const sideLabel = state.selectedTeam === 'A' ? 'Left (Blue)' : 'Right (Red)';
    btnSpawn.textContent = activeCount >= 3
      ? `✅ Team ${state.selectedTeam} Full (3/3 — Click fish to edit)`
      : `➕ Place Team ${state.selectedTeam} #${activeCount + 1} (${sideLabel})`;
    btnSpawn.disabled = activeCount >= 3;

    const slotBtns = document.querySelectorAll('.setup-slot-btn');
    slotBtns.forEach((btn) => {
      const team = btn.dataset.team;
      const idx = Number(btn.dataset.slot);
      const list = team === 'B' ? teamB : teamA;
      const fish = list[idx];
      if (fish) {
        const isSel = fish.id === state.selectedFishId;
        btn.textContent = `#${idx + 1} ${fish.species.animal}`;
        if (team === 'B') {
          btn.className = isSel
            ? 'setup-slot-btn px-2 py-1 rounded-lg text-xs font-bold bg-rose-600 text-white border border-rose-700 shadow-sm'
            : 'setup-slot-btn px-2 py-1 rounded-lg text-xs font-bold bg-white text-rose-800 border border-rose-300 hover:bg-rose-50';
        } else {
          btn.className = isSel
            ? 'setup-slot-btn px-2 py-1 rounded-lg text-xs font-bold bg-blue-600 text-white border border-blue-700 shadow-sm'
            : 'setup-slot-btn px-2 py-1 rounded-lg text-xs font-bold bg-white text-blue-800 border border-blue-300 hover:bg-blue-50';
        }
      } else {
        btn.textContent = `#${idx + 1} Empty`;
        btn.className = 'setup-slot-btn px-2 py-1 rounded-lg text-xs font-bold bg-white text-slate-400 border border-slate-200 hover:bg-slate-50';
      }
    });

    const btnCreateA = document.getElementById('btnCreateTeamA');
    btnCreateA.textContent = teamA.length >= 3 ? '✅ Blue 3/3' : `➕ Add Blue (${teamA.length}/3)`;
    btnCreateA.disabled = teamA.length >= 3;
    btnCreateA.classList.toggle('opacity-50', teamA.length >= 3);

    const btnCreateB = document.getElementById('btnCreateTeamB');
    btnCreateB.textContent = teamB.length >= 3 ? '✅ Red 3/3' : `➕ Add Red (${teamB.length}/3)`;
    btnCreateB.disabled = teamB.length >= 3;
    btnCreateB.classList.toggle('opacity-50', teamB.length >= 3);

    const btnStart = document.getElementById('btnStartMatch');
    btnStart.disabled = teamA.length < 3;
  } else {
    setupPanel.classList.add('hidden');
    btnSpawn.textContent = '🫧 Drop Into Bowl';
    btnSpawn.disabled = false;
    hint.textContent = 'Click inside water to Tap Glass';

    if (state.phase === 'DRAINING') {
      const rem = Math.max(0, state.drainDuration - state.elapsed).toFixed(1);
      const pct = Math.round(state.waterLevel * 100);
      badge.className = 'px-3 py-1 rounded-full text-xs sm:text-sm font-extrabold bg-sky-100 text-sky-800';
      badge.textContent = `💧 Draining — ${pct}% Water (${rem}s left)`;
    } else if (state.phase === 'DRY_REGULATION') {
      const rem = Math.max(0, state.drainDuration - state.elapsed).toFixed(1);
      badge.className = 'px-3 py-1 rounded-full text-xs sm:text-sm font-extrabold bg-amber-100 text-amber-800';
      badge.textContent = `🏜️ Dry Floor — ${rem}s left`;
    } else if (state.phase === 'SUDDEN_DEATH' || state.phase === 'DRY_FINALE') {
      badge.className = 'px-3 py-1 rounded-full text-xs sm:text-sm font-extrabold bg-rose-100 text-rose-700 animate-pulse';
      badge.textContent = `⚡ SUDDEN DEATH — First HP Drop Loses (${state.finaleTimer.toFixed(1)}s)`;
    } else {
      badge.className = 'px-3 py-1 rounded-full text-xs sm:text-sm font-extrabold bg-indigo-100 text-indigo-800';
      badge.textContent = '🏆 Match Complete';
    }
  }
}

export function initUI(state, dbs, actions) {
  const { speciesDB, instinctDB, attackDB, defenseDB } = dbs;
  const selAnim = document.getElementById('selectAnimal');
  const selSp = document.getElementById('selectSpecies');
  const selAtk = document.getElementById('selectAttack');
  const selDef = document.getElementById('selectDefense');

  const animals = [...new Set(speciesDB.map(s => s.animal))];
  for (const anim of animals) {
    const inst = instinctDB.find(i => i.id === anim.toLowerCase());
    const opt = document.createElement('option');
    opt.value = anim;
    opt.textContent = inst ? `${inst.icon} ${anim}` : anim;
    selAnim.appendChild(opt);
  }

  function populateSpeciesForAnimal(animal) {
    selSp.innerHTML = '';
    const list = speciesDB.filter(s => s.animal === animal);
    list.forEach(sp => {
      const opt = document.createElement('option');
      opt.value = sp.id;
      opt.textContent = sp.img ? `🖼️ ${sp.name}` : sp.name;
      selSp.appendChild(opt);
    });
  }

  if (animals.length > 0) {
    populateSpeciesForAnimal(animals[0]);
  }

  function getCurrentInstinctId() {
    const sp = speciesDB.find(s => s.id === selSp.value) || speciesDB[0];
    const anim = sp?.animal || selAnim.value || '';
    const match = instinctDB.find(i => i.id === anim.toLowerCase());
    return match ? match.id : 'natural';
  }

  const cats = [...new Set(attackDB.map(a => a.cat))];
  for (const cat of cats) {
    const grp = document.createElement('optgroup');
    grp.label = cat;
    attackDB.filter(a => a.cat === cat).forEach(a => {
      const opt = document.createElement('option');
      opt.value = a.id;
      opt.textContent = a.name;
      grp.appendChild(opt);
    });
    selAtk.appendChild(grp);
  }

  defenseDB.forEach(d => {
    const opt = document.createElement('option');
    opt.value = d.id;
    opt.textContent = d.name;
    selDef.appendChild(opt);
  });

  const swContainer = document.getElementById('swatchContainer');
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

  function syncSwatchHighlight(hex) {
    document.querySelectorAll('.swatch-btn').forEach(b => {
      b.classList.toggle('active', !!hex && b.dataset.color === hex);
    });
  }

  function refreshCardDescriptions() {
    const sp = speciesDB.find(s => s.id === selSp.value) || speciesDB[0];
    const anim = sp?.animal || selAnim.value || '';
    const inst = instinctDB.find(i => i.id === anim.toLowerCase()) || instinctDB[0];
    const atk = attackDB.find(a => a.id === selAtk.value) || attackDB[0];
    const def = defenseDB.find(d => d.id === selDef.value) || defenseDB[0];

    const animInfoEl = document.getElementById('animalInfo');
    if (!sp) {
      if (animInfoEl) animInfoEl.textContent = '';
      document.getElementById('speciesInfo').textContent = 'No species loaded — check Console for missing module files.';
    } else {
      if (animInfoEl && inst) {
        animInfoEl.textContent = `${inst.icon} ${inst.name} — ${inst.desc}`;
      }
      const drPct = Math.round((sp.dr || 0) * 100);
      document.getElementById('speciesInfo').innerHTML =
        `<div class="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10px] font-bold text-slate-500 mb-1 pb-1 border-b border-slate-200/70">` +
          `<span>⚡ Spd ${sp.speed}</span>` +
          `<span>🦷 Bite ${sp.biteDmg}</span>` +
          `<span>🛡️ DR ${drPct}%</span>` +
          `<span>📏 Size ${sp.radius}</span>` +
        `</div>` +
        (sp.temperament ? `<div class="mb-0.5"><span class="inline-block px-1.5 py-0.5 rounded bg-sky-100 text-sky-800 font-bold text-[10px]">${sp.temperament}</span></div>` : '') +
        `<div><strong class="text-slate-700">Major:</strong> ${sp.major || sp.majorDesc || ''}</div>` +
        `<div><strong class="text-sky-700">Minor:</strong> ${sp.minor || sp.minorDesc || ''}</div>` +
        (sp.leak ? `<div><strong class="text-rose-600">Leak:</strong> ${sp.leak}</div>` : '');
    }

    if (atk) document.getElementById('attackInfo').textContent = `${atk.cat}: ${atk.desc}`;
    if (def) document.getElementById('defenseInfo').textContent = def.desc;
  }

  function getSelectedSetupFish() {
    if (state.phase !== 'SETUP' || !state.selectedFishId) return null;
    return state.creatures.find(c => c.id === state.selectedFishId) || null;
  }

  function updateEditingBanner(fish) {
    const banner = document.getElementById('editingBanner');
    const bannerText = document.getElementById('editingBannerText');
    if (!fish || state.phase !== 'SETUP') {
      banner.classList.add('hidden');
      return;
    }
    const teamList = state.creatures.filter(c => c.team === fish.team);
    const slotNum = teamList.findIndex(c => c.id === fish.id) + 1;
    const isB = fish.team === 'B';
    banner.className = isB
      ? 'rounded-xl bg-rose-50 border border-rose-200 px-2.5 py-1.5 flex items-center justify-between gap-2'
      : 'rounded-xl bg-sky-50 border border-sky-200 px-2.5 py-1.5 flex items-center justify-between gap-2';
    bannerText.className = isB ? 'text-[11px] font-bold text-rose-800' : 'text-[11px] font-bold text-sky-800';
    bannerText.textContent = `${isB ? '🔴' : '🔵'} Editing Team ${fish.team} #${slotNum || '?'} (${fish.species.name})`;
  }

  function applyBuilderToSelectedFish() {
    const fish = getSelectedSetupFish();
    if (!fish) return;
    actions.updateSphishConfig(fish, {
      speciesId: selSp.value,
      instinctId: getCurrentInstinctId(),
      attackId: selAtk.value,
      defenseId: selDef.value,
      color: state.selectedColor
    });
    updateEditingBanner(fish);
  }

  const btnA = document.getElementById('btnTeamA');
  const btnB = document.getElementById('btnTeamB');
  function setBuilderTeam(team) {
    state.selectedTeam = team;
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
    selAnim.value = fish.species.animal;
    populateSpeciesForAnimal(fish.species.animal);
    selSp.value = fish.species.id;
    selAtk.value = fish.attack.id;
    selDef.value = fish.defense.id;

    const isCustomSwatch = PAINT_SWATCHES.includes(fish.color);
    state.selectedColor = isCustomSwatch ? fish.color : null;
    syncSwatchHighlight(state.selectedColor);

    refreshCardDescriptions();
  }

  selAnim.addEventListener('change', () => {
    populateSpeciesForAnimal(selAnim.value);
    refreshCardDescriptions();
    applyBuilderToSelectedFish();
  });
  selSp.addEventListener('change', () => { refreshCardDescriptions(); applyBuilderToSelectedFish(); });
  selAtk.addEventListener('change', () => { refreshCardDescriptions(); applyBuilderToSelectedFish(); });
  selDef.addEventListener('change', () => { refreshCardDescriptions(); applyBuilderToSelectedFish(); });
  refreshCardDescriptions();

  document.getElementById('btnDefaultColor').addEventListener('click', () => {
    state.selectedColor = null;
    syncSwatchHighlight(null);
    applyBuilderToSelectedFish();
  });

  document.getElementById('btnDeselectFish').addEventListener('click', () => {
    state.selectedFishId = null;
    syncBuilderFromFish(null);
  });

  document.getElementById('btnRemoveSelectedFish').addEventListener('click', () => {
    actions.removeSelectedSetupFish();
    syncBuilderFromFish(null);
  });

  btnA.addEventListener('click', () => setBuilderTeam('A'));
  btnB.addEventListener('click', () => setBuilderTeam('B'));

  function createCurrentBuilderFish(teamOverride) {
    const team = teamOverride || state.selectedTeam;
    if (state.phase === 'SETUP') {
      const list = state.creatures.filter(c => c.team === team);
      if (list.length >= 3) return;
      const c = actions.createSetupFish(team, {
        speciesId: selSp.value,
        instinctId: getCurrentInstinctId(),
        attackId: selAtk.value,
        defenseId: selDef.value,
        color: state.selectedColor
      });
      if (c) syncBuilderFromFish(c);
      return;
    }

    const c = actions.createSphish({
      team,
      speciesId: selSp.value,
      instinctId: getCurrentInstinctId(),
      attackId: selAtk.value,
      defenseId: selDef.value,
      color: state.selectedColor
    });
    if (!c) return;
    addLog(`🫧 Dropped ${c.species.name} (${c.instinct.name}) for Team ${c.team}!`,
      c.team === 'A' ? 'text-blue-600' : 'text-rose-600');
  }

  document.getElementById('btnSpawn').addEventListener('click', () => createCurrentBuilderFish());
  document.getElementById('btnCreateTeamA').addEventListener('click', () => createCurrentBuilderFish('A'));
  document.getElementById('btnCreateTeamB').addEventListener('click', () => createCurrentBuilderFish('B'));

  document.querySelectorAll('.setup-slot-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const team = btn.dataset.team || 'A';
      const idx = Number(btn.dataset.slot);
      const list = state.creatures.filter(c => c.team === team);
      if (list[idx]) {
        state.selectedFishId = list[idx].id;
        syncBuilderFromFish(list[idx]);
      } else {
        createCurrentBuilderFish(team);
      }
    });
  });

  document.getElementById('btnQuickFillA').addEventListener('click', () => {
    const created = actions.quickFillSetup('A');
    if (created) syncBuilderFromFish(created);
  });
  document.getElementById('btnQuickFillB').addEventListener('click', () => {
    const created = actions.quickFillSetup('B');
    if (created) syncBuilderFromFish(created);
  });

  document.getElementById('btnStartMatch').addEventListener('click', () => {
    syncBuilderFromFish(null);
    actions.startBattleFromSetup();
  });

  document.getElementById('btnRandomize').addEventListener('click', () => {
    if (!speciesDB.length) return;
    const randSp = speciesDB[Math.floor(Math.random() * speciesDB.length)];
    selAnim.value = randSp.animal;
    populateSpeciesForAnimal(randSp.animal);
    selSp.value = randSp.id;
    selAtk.value = attackDB[Math.floor(Math.random() * attackDB.length)].id;
    selDef.value = defenseDB[Math.floor(Math.random() * defenseDB.length)].id;
    state.selectedColor = null;
    syncSwatchHighlight(null);
    refreshCardDescriptions();
    applyBuilderToSelectedFish();
  });

  document.querySelectorAll('.drain-preset').forEach(btn => {
    btn.addEventListener('click', () => {
      state.drainDuration = Number(btn.dataset.drain);
      document.querySelectorAll('.drain-preset').forEach(b => b.className = 'drain-preset px-2.5 py-1 rounded-lg text-slate-600 hover:bg-white');
      btn.className = 'drain-preset px-2.5 py-1 rounded-lg bg-white text-sky-700 shadow-sm';
      actions.enterSetupMode();
    });
  });

  document.querySelectorAll('.speed-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.speedMult = Number(btn.dataset.speed);
      document.querySelectorAll('.speed-btn').forEach(b => b.className = 'speed-btn px-2 py-1 rounded-lg text-slate-600 hover:bg-white');
      btn.className = 'speed-btn px-2 py-1 rounded-lg bg-white text-sky-700 shadow-sm';
    });
  });

  document.getElementById('btnPause').addEventListener('click', () => {
    state.paused = !state.paused;
    document.getElementById('btnPause').textContent = state.paused ? '▶ Resume' : '⏸ Pause';
  });
  document.getElementById('btnReset').addEventListener('click', () => {
    syncBuilderFromFish(null);
    actions.enterSetupMode();
  });
  document.getElementById('btnStartSetup').addEventListener('click', () => {
    syncBuilderFromFish(null);
    actions.enterSetupMode();
  });
  document.getElementById('btnRematchSetup').addEventListener('click', () => {
    syncBuilderFromFish(null);
    actions.enterSetupMode();
  });
  document.getElementById('btnTapGlass').addEventListener('click', actions.tapRandom);
  document.getElementById('btnPresetQuiet').addEventListener('click', () => {
    syncBuilderFromFish(null);
    actions.loadQuietTankPreset();
  });
  document.getElementById('btnPresetRandom').addEventListener('click', () => {
    syncBuilderFromFish(null);
    actions.loadRandom3v3Preset();
  });
  document.getElementById('btnRematchQuiet').addEventListener('click', () => {
    syncBuilderFromFish(null);
    actions.loadQuietTankPreset();
  });
  document.getElementById('btnRematchRandom').addEventListener('click', () => {
    syncBuilderFromFish(null);
    actions.loadRandom3v3Preset();
  });

  return { syncBuilderFromFish, applyBuilderToSelectedFish };
} 
