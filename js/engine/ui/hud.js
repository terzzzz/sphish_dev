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
  const wilds = state.creatures.filter(c => c.isWild);

  document.getElementById('scoreA').textContent = teamA.length;
  document.getElementById('hpA').textContent = `(${Math.round(teamA.reduce((s, c) => s + c.hp, 0))} HP)`;
  document.getElementById('scoreB').textContent = teamB.length;
  document.getElementById('hpB').textContent = `(${Math.round(teamB.reduce((s, c) => s + c.hp, 0))} HP)`;
  document.getElementById('wildCount').textContent = wilds.length;

  const badge = document.getElementById('phaseBadge');
  if (state.phase === 'DRAINING') {
    const rem = Math.max(0, state.drainDuration - state.elapsed).toFixed(1);
    const pct = Math.round(state.waterLevel * 100);
    badge.className = 'px-3 py-1 rounded-full text-xs sm:text-sm font-extrabold bg-sky-100 text-sky-800';
    badge.textContent = `💧 Draining — ${pct}% Water (${rem}s)`;
  } else if (state.phase === 'DRY_FINALE') {
    badge.className = 'px-3 py-1 rounded-full text-xs sm:text-sm font-extrabold bg-rose-100 text-rose-700 animate-pulse';
    badge.textContent = `🔥 DRY FLOOR FINALE — ${state.finaleTimer.toFixed(1)}s!`;
  } else {
    badge.className = 'px-3 py-1 rounded-full text-xs sm:text-sm font-extrabold bg-indigo-100 text-indigo-800';
    badge.textContent = '🏆 Match Complete';
  }
}

export function initUI(state, dbs, actions) {
  const { speciesDB, attackDB, defenseDB } = dbs;
  const selSp = document.getElementById('selectSpecies');
  const selAtk = document.getElementById('selectAttack');
  const selDef = document.getElementById('selectDefense');

  const animals = [...new Set(speciesDB.map(s => s.animal))];
  for (const anim of animals) {
    const grp = document.createElement('optgroup');
    grp.label = anim;
    speciesDB.filter(s => s.animal === anim).forEach(sp => {
      const opt = document.createElement('option');
      opt.value = sp.id;
      opt.textContent = sp.img ? `🖼️ ${sp.name}` : sp.name;
      grp.appendChild(opt);
    });
    selSp.appendChild(grp);
  }

  const cats = [...new Set(attackDB.map(a => a.cat))];
  for (const cat of cats) {
    const grp = document.createElement('optgroup');
    grp.label = cat;
    attackDB.filter(a => a.cat === cat).forEach(a => {
      const opt = document.createElement('option');
      opt.value = a.id; opt.textContent = a.name;
      grp.appendChild(opt);
    });
    selAtk.appendChild(grp);
  }

  defenseDB.forEach(d => {
    const opt = document.createElement('option');
    opt.value = d.id; opt.textContent = d.name;
    selDef.appendChild(opt);
  });

  const swContainer = document.getElementById('swatchContainer');
  PAINT_SWATCHES.forEach(hex => {
    const btn = document.createElement('button');
    btn.className = 'swatch-btn';
    btn.style.backgroundColor = hex;
    btn.addEventListener('click', () => {
      state.selectedColor = hex;
      document.querySelectorAll('.swatch-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    });
    swContainer.appendChild(btn);
  });

  function refreshCardDescriptions() {
    const sp = speciesDB.find(s => s.id === selSp.value) || speciesDB[0];
    const atk = attackDB.find(a => a.id === selAtk.value) || attackDB[0];
    const def = defenseDB.find(d => d.id === selDef.value) || defenseDB[0];
    document.getElementById('speciesInfo').innerHTML =
      `<div><strong class="text-slate-700">Major:</strong> ${sp.major || sp.majorDesc || ''}</div>` +
      `<div><strong class="text-sky-700">Minor:</strong> ${sp.minor || sp.minorDesc || ''}</div>` +
      (sp.leak ? `<div><strong class="text-rose-600">Leak:</strong> ${sp.leak}</div>` : '');
    document.getElementById('attackInfo').textContent = `${atk.cat}: ${atk.desc}`;
    document.getElementById('defenseInfo').textContent = def.desc;
  }

  selSp.addEventListener('change', refreshCardDescriptions);
  selAtk.addEventListener('change', refreshCardDescriptions);
  selDef.addEventListener('change', refreshCardDescriptions);
  refreshCardDescriptions();

  document.getElementById('btnDefaultColor').addEventListener('click', () => {
    state.selectedColor = null;
    document.querySelectorAll('.swatch-btn').forEach(b => b.classList.remove('active'));
  });

  const btnA = document.getElementById('btnTeamA');
  const btnB = document.getElementById('btnTeamB');
  btnA.addEventListener('click', () => {
    state.selectedTeam = 'A';
    btnA.className = 'py-1.5 rounded-lg text-xs font-bold bg-blue-500 text-white shadow-sm';
    btnB.className = 'py-1.5 rounded-lg text-xs font-bold text-slate-600 hover:bg-white';
  });
  btnB.addEventListener('click', () => {
    state.selectedTeam = 'B';
    btnB.className = 'py-1.5 rounded-lg text-xs font-bold bg-rose-500 text-white shadow-sm';
    btnA.className = 'py-1.5 rounded-lg text-xs font-bold text-slate-600 hover:bg-white';
  });

  document.getElementById('btnSpawn').addEventListener('click', () => {
    const c = actions.createSphish({
      team: state.selectedTeam,
      speciesId: selSp.value,
      attackId: selAtk.value,
      defenseId: selDef.value,
      color: state.selectedColor
    });
    addLog(`🫧 Dropped ${c.species.name} (${c.attack.name}, ${c.defense.name}) for Team ${c.team}!`,
      c.team === 'A' ? 'text-blue-600' : 'text-rose-600');
  });

  document.getElementById('btnRandomize').addEventListener('click', () => {
    selSp.value = speciesDB[Math.floor(Math.random() * speciesDB.length)].id;
    selAtk.value = attackDB[Math.floor(Math.random() * attackDB.length)].id;
    selDef.value = defenseDB[Math.floor(Math.random() * defenseDB.length)].id;
    state.selectedColor = null;
    document.querySelectorAll('.swatch-btn').forEach(b => b.classList.remove('active'));
    refreshCardDescriptions();
  });

  document.querySelectorAll('.drain-preset').forEach(btn => {
    btn.addEventListener('click', () => {
      state.drainDuration = Number(btn.dataset.drain);
      document.querySelectorAll('.drain-preset').forEach(b => b.className = 'drain-preset px-2.5 py-1 rounded-lg text-slate-600 hover:bg-white');
      btn.className = 'drain-preset px-2.5 py-1 rounded-lg bg-white text-sky-700 shadow-sm';
      actions.resetBowl();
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
  document.getElementById('btnReset').addEventListener('click', actions.resetBowl);
  document.getElementById('btnTapGlass').addEventListener('click', actions.tapRandom);
  document.getElementById('btnPresetQuiet').addEventListener('click', actions.loadQuietTankPreset);
  document.getElementById('btnPresetRandom').addEventListener('click', actions.loadRandom3v3Preset);
  document.getElementById('btnRematchQuiet').addEventListener('click', actions.loadQuietTankPreset);
  document.getElementById('btnRematchRandom').addEventListener('click', actions.loadRandom3v3Preset);
}
