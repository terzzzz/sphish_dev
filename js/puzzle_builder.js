// File: js/puzzle_builder.js
// Summary: 100-Stage Campaign Generator & Puzzle Builder module for Animals vs. Tycoons.
//          Generates 100 deterministic, progressively harder stages (3 enemies at Stage 1
//          scaling smoothly to 30 enemies at Stage 100), supports fixed placement (Stages 1–50),
//          custom stage editing & localStorage persistence (Stage 1–100), live testing,
//          JSON export/import, and copyable JS snippets.

(function () {
  'use strict';

  const STORAGE_KEY = 'avt_custom_stages_v2';
  const LEGACY_STORAGE_KEY = 'avt_custom_stages_v1';
  const MAX_STAGES = 100;

  function seededRand(seed) {
    let a = (seed >>> 0) || 1;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const TUTORIAL_STAGES = {
    1: {
      hint: 'Stage 1 — 3 Surveyors. Pick up to 4 species (squad cap: 7 in 1–30, 8 in 31–50, 9 in 51–100; 0–2 per animal = full HP, 3+ = -50%/-75%/-87.5%… HP).',
      waves: [[1.0, 1, 'surveyor'], [3.5, 2, 'surveyor'], [6.0, 3, 'surveyor']]
    },
    2: {
      hint: 'Stage 2 — 3 Surveyors marching down L3 together.',
      waves: [[1.0, 2, 'surveyor'], [2.5, 2, 'surveyor'], [4.0, 2, 'surveyor']]
    },
    3: {
      hint: 'Stage 3 — 4 Surveyors pushing the outer lanes L1 & L5.',
      waves: [[1.0, 0, 'surveyor'], [2.8, 4, 'surveyor'], [5.0, 0, 'surveyor'], [6.8, 4, 'surveyor']]
    },
    4: {
      hint: 'Stage 4 — Fast Contractors (6 HP) join the Surveyors on L2 & L4.',
      waves: [[1.0, 1, 'surveyor'], [2.8, 3, 'contractor'], [5.2, 1, 'contractor'], [7.4, 3, 'surveyor']]
    },
    5: {
      hint: 'Stage 5 — Litter Dumpers plant SOLD signs along L3 & L2.',
      waves: [[1.0, 2, 'dumper'], [2.6, 1, 'surveyor'], [4.5, 2, 'dumper'], [6.6, 3, 'surveyor']]
    },
    6: {
      hint: 'Stage 6 — Ranged Sprayers deal 2× damage to Insects + poison.',
      waves: [[1.0, 1, 'sprayer'], [3.0, 3, 'surveyor'], [5.2, 3, 'sprayer'], [7.4, 1, 'surveyor']]
    },
    7: {
      hint: 'Stage 7 — 4 tycoons stack into L3 with 1 scout on L1.',
      waves: [[1.0, 2, 'surveyor'], [2.2, 2, 'dumper'], [3.4, 2, 'contractor'], [4.8, 0, 'surveyor'], [6.0, 2, 'surveyor']]
    },
    8: {
      hint: 'Stage 8 — Contractors & Surveyors spread across all 5 lanes.',
      waves: [[1.0, 0, 'contractor'], [2.8, 4, 'surveyor'], [4.6, 1, 'contractor'], [6.4, 3, 'surveyor'], [8.2, 2, 'contractor']]
    },
    9: {
      hint: 'Stage 9 — Sprayers escort Litter Dumpers on L1, L3 & L5.',
      waves: [[1.0, 0, 'dumper'], [2.4, 0, 'sprayer'], [4.4, 2, 'dumper'], [5.8, 2, 'sprayer'], [7.8, 4, 'sprayer']]
    },
    10: {
      hint: 'Stage 10 — First Foreman (10 HP) leads an escort down L3!',
      waves: [[1.0, 1, 'surveyor'], [2.5, 3, 'surveyor'], [4.2, 2, 'boss'], [6.2, 2, 'sprayer'], [8.0, 1, 'contractor']]
    }
  };

  function buildCampaignStage(num, allSpeciesIds) {
    const inv = {};
    for (const id of allSpeciesIds) inv[id] = 9;

    if (TUTORIAL_STAGES[num]) {
      const tut = TUTORIAL_STAGES[num];
      return {
        name: `Stage ${num}`,
        hint: tut.hint,
        sb: 0,
        inv,
        waves: tut.waves.map(w => [w[0], w[1], w[2]])
      };
    }

    // Enemy count grows smoothly from 3 (Stage 1) to 30 (Stage 100)
    const enemyCount = Math.round(3 + ((num - 1) / (MAX_STAGES - 1)) * 27);
    const rng = seededRand(num * 7919 + 104729);
    const waves = [];
    const types = [];

    // Archetype rotation for Stages 11–60 (rich enemy-type & lane-split variations!)
    const archetypes = [
      'SINGLE_STAMPEDE',   // Heavy 1-lane stack (Ox & funnel dream)
      'TWIN_PINCER',       // Outer flanks L1/L2 & L4/L5 only
      'CENTER_SPEARHEAD',  // Dense L2-L3-L4 wedge
      'CONTRACTOR_BLITZ',  // High-speed Contractor rush across all 5 lanes
      'TOXIC_WALL',        // Sprayer-heavy + Dumper escorts
      'DUMPER_CONVOY',     // 2-lane Dumper + Foreman/Contractor convoys
      'CHECKERBOARD_DUAL'  // Simultaneous dual-lane drops alternating L1/L3/L5 & L2/L4
    ];
    const isMilestoneBoss = (num <= 60 && num % 10 === 0) || num === 100;
    const arch = isMilestoneBoss ? 'BOSS_SIEGE' : archetypes[(num - 11) % archetypes.length];

    let hint = '';
    const capNote = num <= 30 ? 'Squad cap: 7' : (num <= 50 ? 'Squad cap: 8' : 'Squad cap: 9 · Redeploy Open');
    if (num === 31) {
      hint = `Stage 31 — Phase 2! Squad cap raised to 8 (edit formation here, then locked through Stage 50) · ${enemyCount} tycoons.`;
    } else if (num === 51) {
      hint = `Stage 51 — Phase 3! Squad cap raised to 9 & Redeploy unlocked · ${enemyCount} tycoons.`;
    } else if (num === 100) {
      hint = `Stage 100 — Final Battle! All 30 tycoons & 6 Foremen incoming (${capNote}).`;
    } else {
      hint = `Stage ${num} — ${enemyCount} tycoons incoming (${capNote}).`;
    }

    // 1. Build enemy-type composition based on archetype & stage tier
    if (num === 100) {
      for (let i = 0; i < 4; i++) types.push('surveyor');
      for (let i = 0; i < 5; i++) types.push('dumper');
      for (let i = 0; i < 8; i++) types.push('contractor');
      for (let i = 0; i < 7; i++) types.push('sprayer');
      for (let i = 0; i < 6; i++) types.push('boss');
    } else if (arch === 'BOSS_SIEGE') {
      const bossCnt = Math.max(1, Math.min(4, Math.floor(num / 20)));
      const sprayerCnt = Math.max(2, Math.floor(enemyCount * 0.25));
      const contractorCnt = Math.max(2, Math.floor(enemyCount * 0.28));
      const dumperCnt = Math.max(1, Math.floor(enemyCount * 0.18));
      for (let i = 0; i < bossCnt; i++) types.push('boss');
      for (let i = 0; i < sprayerCnt; i++) types.push('sprayer');
      for (let i = 0; i < contractorCnt; i++) types.push('contractor');
      for (let i = 0; i < dumperCnt; i++) types.push('dumper');
      while (types.length < enemyCount) types.push('surveyor');
      while (types.length > enemyCount) types.pop();
    } else if (num <= 60) {
      for (let i = 0; i < enemyCount; i++) {
        const r = rng();
        const allowBoss = num >= 25;
        if (arch === 'CONTRACTOR_BLITZ') {
          if (allowBoss && i === enemyCount - 1 && num >= 35) types.push('boss');
          else if (r < 0.58) types.push('contractor');
          else if (r < 0.78) types.push('surveyor');
          else types.push('sprayer');
        } else if (arch === 'TOXIC_WALL') {
          if (allowBoss && i === enemyCount - 1 && num >= 36) types.push('boss');
          else if (r < 0.50) types.push('sprayer');
          else if (r < 0.78) types.push('dumper');
          else types.push('contractor');
        } else if (arch === 'DUMPER_CONVOY') {
          if (allowBoss && r < 0.14) types.push('boss');
          else if (r < 0.48) types.push('dumper');
          else if (r < 0.76) types.push('contractor');
          else types.push('sprayer');
        } else if (arch === 'SINGLE_STAMPEDE') {
          if (allowBoss && i === enemyCount - 1) types.push('boss');
          else if (r < 0.34) types.push('contractor');
          else if (r < 0.62) types.push('dumper');
          else if (r < 0.80) types.push('sprayer');
          else types.push('surveyor');
        } else {
          // TWIN_PINCER, CENTER_SPEARHEAD, CHECKERBOARD_DUAL — balanced escalating mix
          if (allowBoss && r < 0.08 + Math.max(0, num - 25) * 0.003) types.push('boss');
          else if (r < 0.30) types.push('sprayer');
          else if (r < 0.52) types.push('dumper');
          else if (r < 0.80) types.push('contractor');
          else types.push('surveyor');
        }
      }
    } else {
      // Stages 61–99 late corporate siege
      for (let i = 0; i < enemyCount; i++) {
        const r = rng();
        if (r < 0.18) types.push('boss');
        else if (r < 0.46) types.push('sprayer');
        else if (r < 0.65) types.push('dumper');
        else if (r < 0.92) types.push('contractor');
        else types.push('surveyor');
      }
    }

    // Deterministic pre-keyed sort (100% identical across all JS engines)
    const weight = { surveyor: 0, dumper: 1, contractor: 2, sprayer: 3, boss: 4 };
    const keyed = types.map((tp, idx) => ({ tp, idx, k: weight[tp] + rng() * 1.6 }));
    keyed.sort((a, b) => (a.k - b.k) || (a.idx - b.idx));
    for (let i = 0; i < keyed.length; i++) types[i] = keyed[i].tp;

    // 2. Lane-split pattern & pacing based on archetype
    const baseGap = Math.max(0.85, 2.35 - (num - 1) * 0.0155);
    const focusLane = (num * 2) % 5;
    const convoyA = num % 5, convoyB = (num + 2) % 5;
    let t = 1.0;
    let lastLane = -1;

    for (let i = 0; i < enemyCount; i++) {
      let lane = 2;
      let stepGap = baseGap * (0.75 + rng() * 0.5);

      if (arch === 'SINGLE_STAMPEDE') {
        // 70% piled into focusLane, 30% flanking distraction
        lane = (i % 4 !== 3) ? focusLane : ((focusLane + 2) % 5);
        stepGap = (lane === focusLane) ? Math.max(0.8, baseGap * 0.72) : baseGap * 1.05;
      } else if (arch === 'TWIN_PINCER') {
        const flankPool = [0, 1, 3, 4];
        lane = flankPool[(i + Math.floor(rng() * 2) * 2) % flankPool.length];
        if (i % 2 === 0 && i < enemyCount - 1) stepGap = 0.45; // paired top+bottom pincer
      } else if (arch === 'CENTER_SPEARHEAD') {
        const centerPool = [1, 2, 3];
        lane = centerPool[Math.floor(rng() * centerPool.length)];
        if (lane === lastLane && rng() < 0.5) lane = 2;
      } else if (arch === 'DUMPER_CONVOY') {
        lane = (i % 2 === 0) ? convoyA : convoyB;
      } else if (arch === 'CHECKERBOARD_DUAL') {
        const grp = (Math.floor(i / 2) % 2 === 0) ? [0, 2, 4] : [1, 3];
        lane = grp[i % grp.length];
        if (i % 2 === 0 && i < enemyCount - 1) stepGap = 0.35; // simultaneous dual drop
      } else {
        // CONTRACTOR_BLITZ, TOXIC_WALL, BOSS_SIEGE, 61–100: full 5-lane pressure
        lane = Math.floor(rng() * 5);
        if (lane === lastLane && rng() < 0.65) lane = (lane + 1 + Math.floor(rng() * 4)) % 5;
        if (num >= 20 && i < enemyCount - 1 && rng() < Math.min(0.28, (num - 15) * 0.004)) stepGap = 0.4;
      }

      lastLane = lane;
      waves.push([Math.round(t * 10) / 10, lane, types[i]]);
      t += stepGap;
    }

    waves.sort((a, b) => a[0] - b[0] || a[1] - b[1]);

    return {
      name: `Stage ${num}`,
      hint,
      sb: 0,
      inv,
      waves
    };
  }

  function loadCustomMap() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return (parsed && typeof parsed === 'object') ? parsed : {};
    } catch {
      return {};
    }
  }

  function saveCustomMap(map) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
      return true;
    } catch {
      return false;
    }
  }

  function cloneStageData(src, stageNum = null) {
    return {
      name: stageNum ? `Stage ${stageNum}` : (src.name || 'Stage'),
      hint: src.hint || '',
      sb: src.sb ? 1 : 0,
      inv: Object.assign({}, src.inv || {}),
      waves: Array.isArray(src.waves) ? src.waves.map(w => [Number(w[0]) || 0, Number(w[1]) || 0, String(w[2] || 'surveyor')]) : []
    };
  }

  function createStageManager(allSpeciesIds, sandboxStage) {
    const customMap = loadCustomMap();
    const defaultsByNum = {};
    for (let n = 1; n <= MAX_STAGES; n++) {
      defaultsByNum[n] = buildCampaignStage(n, allSpeciesIds);
    }

    function getSlot(num) {
      if (customMap[num]) {
        const d = cloneStageData(customMap[num], num);
        d.stageNum = num;
        d.isCustom = true;
        d.isEmpty = false;
        return d;
      }
      const d = cloneStageData(defaultsByNum[num] || defaultsByNum[1], num);
      d.stageNum = num;
      d.isCustom = false;
      d.isEmpty = false;
      return d;
    }

    function getAllStages() {
      const list = [];
      for (let n = 1; n <= MAX_STAGES; n++) list.push(getSlot(n));
      const sb = cloneStageData(sandboxStage);
      sb.stageNum = MAX_STAGES + 1;
      sb.isSandbox = true;
      sb.isEmpty = false;
      list.push(sb);
      return list;
    }

    function saveSlot(num, data) {
      if (num < 1 || num > MAX_STAGES) return false;
      const clean = cloneStageData(data, num);
      clean.name = `Stage ${num}`;
      clean.sb = 0;
      clean.waves.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      const cleanInv = {};
      for (const k of Object.keys(clean.inv)) {
        const v = Math.max(0, Math.min(99, Math.floor(Number(clean.inv[k]) || 0)));
        if (v > 0) cleanInv[k] = v;
      }
      clean.inv = cleanInv;
      customMap[num] = clean;
      return saveCustomMap(customMap);
    }

    function deleteSlot(num) {
      if (customMap[num]) {
        delete customMap[num];
        saveCustomMap(customMap);
        return true;
      }
      return false;
    }

    function countCustom() {
      let c = 0;
      for (let n = 1; n <= MAX_STAGES; n++) if (customMap[n]) c++;
      return c;
    }

    function countBuilt() {
      return MAX_STAGES;
    }

    function exportAllBuilt() {
      const out = {};
      for (let n = 1; n <= MAX_STAGES; n++) {
        const s = getSlot(n);
        out[n] = { name: s.name, hint: s.hint, sb: 0, inv: s.inv, waves: s.waves };
      }
      return out;
    }

    function importJson(obj) {
      let imported = 0;
      if (Array.isArray(obj)) {
        obj.forEach((item, idx) => {
          const n = item && item.stageNum ? Number(item.stageNum) : idx + 1;
          if (n >= 1 && n <= MAX_STAGES && item && Array.isArray(item.waves)) {
            saveSlot(n, item);
            imported++;
          }
        });
      } else if (obj && typeof obj === 'object') {
        const entries = obj.stages && typeof obj.stages === 'object' ? obj.stages : obj;
        for (const key of Object.keys(entries)) {
          const n = Number(key);
          const item = entries[key];
          if (n >= 1 && n <= MAX_STAGES && item && Array.isArray(item.waves)) {
            saveSlot(n, item);
            imported++;
          }
        }
      }
      return imported;
    }

    function toJsSnippet(num) {
      const s = getSlot(num);
      const compactWaves = s.waves.map(w => `[${w[0]},${w[1]},'${w[2]}']`).join(',');
      const compactInv = Object.entries(s.inv).map(([k, v]) => `${k}:${v}`).join(',');
      return `{\n  name: ${JSON.stringify(s.name)},\n  hint: ${JSON.stringify(s.hint)},\n  sb: 0,\n  inv: {${compactInv}},\n  waves: [${compactWaves}]\n}`;
    }

    return {
      MAX_STAGES,
      getSlot,
      getAllStages,
      saveSlot,
      deleteSlot,
      countBuilt,
      countCustom,
      exportAllBuilt,
      importJson,
      toJsSnippet,
      hasDefault: (num) => !!defaultsByNum[num],
      isCustom: (num) => !!customMap[num]
    };
  }

  function initPuzzleBuilder(api) {
    const { SP, EN, FAMS, FCOL, stageManager, onStagesChanged, onTestDraft, onSelectStageIndex, getCurrentStageIndex } = api;
    const panel = document.getElementById('puzzleBuilderPanel');
    if (!panel) return null;

    let draft = {
      slot: 1,
      hint: 'Place your animals strategically to repel every wave!',
      inv: { common_mantis: 2, common_hedgehog: 2, common_bee: 1, common_ox: 1, common_pangolin: 1 },
      waves: [
        [1.0, 2, 'surveyor'],
        [3.0, 1, 'contractor'],
        [5.0, 3, 'sprayer']
      ]
    };

    const $b = id => document.getElementById(id);

    function populateSlotDropdown() {
      const sel = $b('pbSlotSelect');
      if (!sel) return;
      const prev = Number(sel.value) || draft.slot;
      sel.innerHTML = '';
      for (let n = 1; n <= stageManager.MAX_STAGES; n++) {
        const s = stageManager.getSlot(n);
        const opt = document.createElement('option');
        opt.value = n;
        const badge = s.isCustom ? ' ★' : '';
        opt.textContent = `Stage ${n} (${s.waves.length} foes)${badge}`;
        sel.appendChild(opt);
      }
      sel.value = String(Math.max(1, Math.min(stageManager.MAX_STAGES, prev)));
      draft.slot = Number(sel.value);
      const saveBtn = $b('pbBtnSave');
      if (saveBtn) saveBtn.textContent = `💾 Save as Stage ${draft.slot}`;
      const prog = $b('pbProgress');
      if (prog) {
        const cust = stageManager.countCustom();
        prog.textContent = `${stageManager.MAX_STAGES} Campaign Stages` + (cust ? ` · ${cust} Custom ★` : '');
      }
    }

    function updateEnemyPreview() {
      const tp = $b('pbWaveEnemy')?.value || 'surveyor';
      const e = EN[tp];
      const box = $b('pbEnemyHint');
      if (!e || !box) return;
      box.innerHTML = `<strong>${e.ic} ${e.name}</strong> <span style="color:var(--wn)">(${e.hp} HP · ${e.speedLabel} · ${e.attackStyle})</span> — ${e.behavior}`;
    }

    function renderWaveList() {
      const list = $b('pbWaveList');
      const sum = $b('pbWaveSummary');
      if (!list) return;
      draft.waves.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      list.innerHTML = '';
      let totalHp = 0;
      draft.waves.forEach((w, idx) => {
        const e = EN[w[2]] || EN.surveyor;
        totalHp += e.hp;
        const row = document.createElement('div');
        row.className = 'pb-wave-chip';
        row.innerHTML = `<span><strong>${Number(w[0]).toFixed(1)}s</strong> · L${w[1] + 1} · ${e.ic} ${e.name} <small>(${e.hp}HP)</small></span>`;
        const del = document.createElement('button');
        del.type = 'button';
        del.className = 'pb-x';
        del.title = 'Remove wave entry';
        del.textContent = '✕';
        del.onclick = () => { draft.waves.splice(idx, 1); renderWaveList(); };
        row.appendChild(del);
        list.appendChild(row);
      });
      if (!draft.waves.length) {
        list.innerHTML = '<div style="color:var(--mu);font-size:.76rem;padding:4px">No human waves scheduled yet — add enemies above!</div>';
      }
      if (sum) sum.textContent = `${draft.waves.length} enemies · ${totalHp} total HP`;
    }

    function renderInvGrid() {
      const wrap = $b('pbInvGrid');
      const sum = $b('pbInvSummary');
      if (!wrap) return;
      wrap.innerHTML = '';
      let totalUnits = 0;

      for (const fam of FAMS) {
        const specs = Object.values(SP).filter(s => s.fam === fam);
        const sec = document.createElement('div');
        sec.className = 'pb-fam-sec';
        sec.innerHTML = `<div class="pb-fam-title" style="color:${FCOL[fam]}">${fam}</div>`;
        const grid = document.createElement('div');
        grid.className = 'pb-inv-items';
        for (const s of specs) {
          const cnt = Math.max(0, Math.floor(Number(draft.inv[s.id]) || 0));
          totalUnits += cnt;
          const item = document.createElement('div');
          item.className = 'pb-inv-item' + (cnt > 0 ? ' has' : '');
          item.title = `${s.name}: ${s.desc}`;
          item.innerHTML = `<span class="pb-inv-name">${s.ic} ${s.short}</span>`;
          const ctrl = document.createElement('div');
          ctrl.className = 'pb-step';
          const bMin = document.createElement('button');
          bMin.type = 'button'; bMin.textContent = '−';
          bMin.onclick = () => {
            const next = Math.max(0, (draft.inv[s.id] || 0) - 1);
            if (next === 0) delete draft.inv[s.id]; else draft.inv[s.id] = next;
            renderInvGrid();
          };
          const val = document.createElement('span');
          val.textContent = cnt;
          const bPlus = document.createElement('button');
          bPlus.type = 'button'; bPlus.textContent = '+';
          bPlus.onclick = () => {
            draft.inv[s.id] = Math.min(20, (draft.inv[s.id] || 0) + 1);
            renderInvGrid();
          };
          ctrl.append(bMin, val, bPlus);
          item.appendChild(ctrl);
          grid.appendChild(item);
        }
        sec.appendChild(grid);
        wrap.appendChild(sec);
      }
      if (sum) sum.textContent = `${totalUnits} stock (mode caps at 4 species / 7 placed)`;
    }

    function setStatus(msg, kind = 'ok') {
      const el = $b('pbStatus');
      if (!el) return;
      el.textContent = msg;
      el.style.color = kind === 'err' ? '#fca5a5' : kind === 'warn' ? '#fcd34d' : '#6ee7b7';
    }

    function loadSlotIntoDraft(num) {
      const slot = stageManager.getSlot(num);
      draft.slot = num;
      draft.hint = slot.hint || 'Place your animals strategically to repel every wave!';
      draft.inv = Object.assign({}, slot.inv || {});
      draft.waves = (slot.waves || []).map(w => [Number(w[0]), Number(w[1]), String(w[2])]);

      if ($b('pbSlotSelect')) $b('pbSlotSelect').value = String(num);
      if ($b('pbHintInput')) $b('pbHintInput').value = draft.hint;
      if ($b('pbBtnSave')) $b('pbBtnSave').textContent = `💾 Save as Stage ${num}`;
      renderWaveList();
      renderInvGrid();
      setStatus(`Loaded Stage ${num} (${draft.waves.length} enemies) into editor.`, 'ok');
    }

    function buildDraftObject() {
      const hint = ($b('pbHintInput')?.value || '').trim() || 'Defend the habitat from every incoming developer!';
      draft.hint = hint;
      return {
        name: `Stage ${draft.slot}`,
        hint,
        sb: 0,
        isCustom: true,
        inv: Object.assign({}, draft.inv),
        waves: draft.waves.map(w => [Number(w[0]), Number(w[1]), String(w[2])]).sort((a, b) => a[0] - b[0] || a[1] - b[1])
      };
    }

    const enemySel = $b('pbWaveEnemy');
    if (enemySel) {
      enemySel.innerHTML = '';
      Object.entries(EN).forEach(([k, e]) => {
        const o = document.createElement('option');
        o.value = k;
        o.textContent = `${e.ic} ${e.name} (${e.hp} HP)`;
        enemySel.appendChild(o);
      });
      enemySel.onchange = updateEnemyPreview;
    }

    $b('pbSlotSelect').onchange = e => {
      draft.slot = Number(e.target.value) || 1;
      $b('pbBtnSave').textContent = `💾 Save as Stage ${draft.slot}`;
    };

    $b('pbBtnLoadSlot').onclick = () => loadSlotIntoDraft(Number($b('pbSlotSelect').value) || 1);

    $b('pbBtnAddWave').onclick = () => {
      const t0 = Math.max(0.5, Math.min(240, Number($b('pbWaveTime').value) || 1));
      const lane = Math.max(0, Math.min(4, Number($b('pbWaveLane').value) || 0));
      const tp = $b('pbWaveEnemy').value || 'surveyor';
      const qty = Math.max(1, Math.min(10, Math.floor(Number($b('pbWaveQty').value) || 1)));
      const gap = Math.max(0.4, Math.min(20, Number($b('pbWaveGap').value) || 1.5));
      for (let i = 0; i < qty; i++) {
        draft.waves.push([Math.round((t0 + i * gap) * 10) / 10, lane, tp]);
      }
      $b('pbWaveTime').value = (Math.round((t0 + qty * gap) * 10) / 10).toFixed(1);
      renderWaveList();
      setStatus(`Added ${qty}× ${EN[tp].name} on Lane ${lane + 1}.`, 'ok');
    };

    $b('pbBtnClearWaves').onclick = () => {
      draft.waves = [];
      renderWaveList();
      setStatus('Cleared all waves from draft.', 'warn');
    };

    $b('pbBtnInvClear').onclick = () => {
      draft.inv = {};
      renderInvGrid();
      setStatus('Cleared animal stock.', 'warn');
    };

    $b('pbBtnInvStarter').onclick = () => {
      draft.inv = { common_chameleon: 7, common_mantis: 7, common_hedgehog: 7, common_bee: 7, common_ox: 7, common_pangolin: 7 };
      renderInvGrid();
      setStatus('Enabled all 6 Common species (Basic Mode pool).', 'ok');
    };

    $b('pbBtnInvAll1').onclick = () => {
      draft.inv = Object.fromEntries(Object.keys(SP).map(k => [k, 7]));
      renderInvGrid();
      setStatus('Enabled all 23 species (Advanced Mode pool).', 'ok');
    };

    $b('pbBtnTest').onclick = () => {
      const obj = buildDraftObject();
      if (!obj.waves.length) {
        setStatus('Add at least 1 human wave before testing!', 'err');
        return;
      }
      if (!Object.keys(obj.inv).length) {
        setStatus('Allow at least 1 animal in the budget before testing!', 'err');
        return;
      }
      onTestDraft(obj);
      setStatus(`Testing Stage ${draft.slot} draft on the lawn! Place your animals and press ▶ RUN.`, 'ok');
    };

    $b('pbBtnSave').onclick = () => {
      const obj = buildDraftObject();
      if (!obj.waves.length) {
        setStatus('Add at least 1 human wave before saving!', 'err');
        return;
      }
      if (!Object.keys(obj.inv).length) {
        setStatus('Allow at least 1 animal in the budget before saving!', 'err');
        return;
      }
      const ok = stageManager.saveSlot(draft.slot, obj);
      if (ok) {
        populateSlotDropdown();
        onStagesChanged();
        onSelectStageIndex(draft.slot - 1);
        setStatus(`Saved "${obj.name}"! Available in the Stage selector & persisted locally.`, 'ok');
      } else {
        setStatus('Could not write to browser storage (localStorage full or blocked). Use Export JSON instead.', 'err');
      }
    };

    $b('pbBtnDeleteSlot').onclick = () => {
      const num = draft.slot;
      const existed = stageManager.deleteSlot(num);
      populateSlotDropdown();
      onStagesChanged();
      loadSlotIntoDraft(num);
      setStatus(existed
        ? `Reset Stage ${num} back to built-in 100-stage campaign wave.`
        : `Stage ${num} is already using its built-in campaign wave.`, 'warn');
    };

    $b('pbBtnExport').onclick = () => {
      const payload = {
        game: 'Animals vs. Tycoons',
        version: 2,
        maxStages: stageManager.MAX_STAGES,
        exportedAt: new Date().toISOString(),
        stages: stageManager.exportAllBuilt()
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `animals_vs_tycoons_100_stages.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setStatus(`Exported all ${Object.keys(payload.stages).length} stages to JSON file.`, 'ok');
    };

    $b('pbBtnImport').onclick = () => $b('pbImportFile')?.click();
    $b('pbImportFile').onchange = e => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result || '{}'));
          const count = stageManager.importJson(parsed);
          populateSlotDropdown();
          onStagesChanged();
          loadSlotIntoDraft(draft.slot);
          setStatus(`Imported ${count} stage(s) successfully!`, 'ok');
        } catch {
          setStatus('Invalid JSON file — could not import stages.', 'err');
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    };

    $b('pbBtnCopyJs').onclick = () => {
      const code = stageManager.toJsSnippet(draft.slot);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(code).then(
          () => setStatus(`Copied Stage ${draft.slot} JS code to clipboard!`, 'ok'),
          () => setStatus('Clipboard blocked — use Export JSON instead.', 'warn')
        );
      } else {
        setStatus('Clipboard unavailable — use Export JSON instead.', 'warn');
      }
    };

    populateSlotDropdown();
    updateEnemyPreview();
    if ($b('pbHintInput')) $b('pbHintInput').value = draft.hint;
    renderWaveList();
    renderInvGrid();

    return {
      open: (stageIdx) => {
        panel.classList.add('show');
        populateSlotDropdown();
        const cur = (typeof stageIdx === 'number' ? stageIdx : getCurrentStageIndex()) + 1;
        if (cur >= 1 && cur <= stageManager.MAX_STAGES) {
          loadSlotIntoDraft(cur);
        }
      },
      close: () => panel.classList.remove('show'),
      toggle: () => {
        if (panel.classList.contains('show')) {
          panel.classList.remove('show');
          return false;
        }
        panel.classList.add('show');
        populateSlotDropdown();
        const cur = getCurrentStageIndex() + 1;
        if (cur >= 1 && cur <= stageManager.MAX_STAGES) {
          loadSlotIntoDraft(cur);
        }
        return true;
      },
      isOpen: () => panel.classList.contains('show'),
      refreshSlots: populateSlotDropdown
    };
  }

  window.PuzzleBuilder = {
    MAX_STAGES,
    createStageManager,
    initPuzzleBuilder
  };
})();
