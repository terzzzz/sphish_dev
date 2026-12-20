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

  function buildCampaignStage(num, allSpeciesIds) {
    // Enemy count grows smoothly from 3 (Stage 1) to 30 (Stage 100)
    const enemyCount = Math.round(3 + ((num - 1) / (MAX_STAGES - 1)) * 27);
    const rng = seededRand(num * 7919 + 104729);
    const waves = [];

    // Difficulty tier & tactical hints
    let hint = '';
    if (num === 1) {
      hint = 'Stage 1: Place your team (up to 4 species, max 7 animals). Your formation stays fixed through Stage 50!';
    } else if (num <= 10) {
      hint = `Stage ${num} (Fixed Formation 1–50): ${enemyCount} scouts incoming — hold the meadow lanes!`;
    } else if (num <= 25) {
      hint = `Stage ${num} (Fixed Formation 1–50): ${enemyCount} developers — watch for fast Contractors & Litter Dumpers!`;
    } else if (num <= 49) {
      hint = `Stage ${num} (Fixed Formation 1–50): ${enemyCount} tycoons — Toxic Sprayers & Foremen join the push!`;
    } else if (num === 50) {
      hint = `Stage 50 Milestone (Fixed Formation Finale): ${enemyCount} tycoons led by Foremen! Clear to unlock tactical redeploy at Stage 51.`;
    } else if (num === 51) {
      hint = `Stage 51 (Redeploy Unlocked!): You may now reposition or rebuild your 4-species / 7-animal team for Stages 51–100!`;
    } else if (num <= 75) {
      hint = `Stage ${num}: ${enemyCount} tycoons — heavy Contractors, Sprayers, and Foremen attacking across all 5 lanes.`;
    } else if (num <= 99) {
      hint = `Stage ${num} (Corporate Siege): ${enemyCount} elite tycoons! Coordinate stuns, funnels, and heavy walls.`;
    } else {
      hint = `FINAL STAGE 100: All 30 Tycoons & 6 Foremen storm the habitat! Hold the line to save the countryside!`;
    }

    // Build enemy type composition pool based on stage difficulty
    const types = [];
    if (num === 100) {
      for (let i = 0; i < 4; i++) types.push('surveyor');
      for (let i = 0; i < 5; i++) types.push('dumper');
      for (let i = 0; i < 8; i++) types.push('contractor');
      for (let i = 0; i < 7; i++) types.push('sprayer');
      for (let i = 0; i < 6; i++) types.push('boss');
    } else if (num === 50) {
      // Mid-campaign milestone boss stage (16 enemies)
      for (let i = 0; i < 4; i++) types.push('surveyor');
      for (let i = 0; i < 3; i++) types.push('dumper');
      for (let i = 0; i < 4; i++) types.push('contractor');
      for (let i = 0; i < 3; i++) types.push('sprayer');
      for (let i = 0; i < 2; i++) types.push('boss');
    } else {
      for (let i = 0; i < enemyCount; i++) {
        const r = rng();
        if (num <= 5) {
          types.push('surveyor');
        } else if (num <= 10) {
          if (num >= 9 && i === enemyCount - 1) types.push('dumper');
          else if (r < 0.28) types.push('contractor');
          else types.push('surveyor');
        } else if (num <= 17) {
          if (r < 0.24) types.push('dumper');
          else if (r < 0.56) types.push('contractor');
          else types.push('surveyor');
        } else if (num <= 34) {
          if (r < 0.22) types.push('sprayer');
          else if (r < 0.42) types.push('dumper');
          else if (r < 0.72) types.push('contractor');
          else types.push('surveyor');
        } else if (num <= 55) {
          if (i === enemyCount - 1 && num % 5 === 0) types.push('boss');
          else if (r < 0.08 + (num - 34) * 0.004) types.push('boss');
          else if (r < 0.34) types.push('sprayer');
          else if (r < 0.54) types.push('dumper');
          else if (r < 0.84) types.push('contractor');
          else types.push('surveyor');
        } else if (num <= 80) {
          if (r < 0.14 + (num - 55) * 0.003) types.push('boss');
          else if (r < 0.42) types.push('sprayer');
          else if (r < 0.62) types.push('dumper');
          else if (r < 0.90) types.push('contractor');
          else types.push('surveyor');
        } else {
          if (r < 0.20) types.push('boss');
          else if (r < 0.48) types.push('sprayer');
          else if (r < 0.66) types.push('dumper');
          else if (r < 0.94) types.push('contractor');
          else types.push('surveyor');
        }
      }
      // Ensure at least one Foreman on boss milestones (35, 40, 45, 55, 60, ..., 95)
      if (num >= 35 && num % 5 === 0 && !types.includes('boss')) {
        types[types.length - 1] = 'boss';
      }
    }

    // Sort deterministically across all JS engines (pre-compute random key per enemy)
    const weight = { surveyor: 0, dumper: 1, contractor: 2, sprayer: 3, boss: 4 };
    const keyed = types.map((tp, idx) => ({ tp, idx, k: weight[tp] + rng() * 1.8 }));
    keyed.sort((a, b) => (a.k - b.k) || (a.idx - b.idx));
    for (let i = 0; i < keyed.length; i++) types[i] = keyed[i].tp;

    // Lane pool expands smoothly in early stages, all 5 lanes from Stage 5+
    const lanePool = num <= 2 ? [1, 2, 3] : (num <= 4 ? [0, 1, 2, 3] : [0, 1, 2, 3, 4]);
    // Base interval tightens gently from 2.4s down to ~0.85s
    const baseGap = Math.max(0.8, 2.45 - (num - 1) * 0.0165);
    let t = 1.0;
    let lastLane = -1;

    for (let i = 0; i < enemyCount; i++) {
      let lane = lanePool[Math.floor(rng() * lanePool.length)];
      if (lane === lastLane && lanePool.length > 1 && rng() < 0.65) {
        lane = lanePool[(lanePool.indexOf(lane) + 1 + Math.floor(rng() * (lanePool.length - 1))) % lanePool.length];
      }
      lastLane = lane;
      waves.push([Math.round(t * 10) / 10, lane, types[i]]);
      // Occasional simultaneous dual-lane push on higher stages
      const dualPush = num >= 25 && i < enemyCount - 1 && rng() < Math.min(0.28, (num - 20) * 0.004);
      const stepGap = dualPush ? 0.4 : (baseGap * (0.72 + rng() * 0.56));
      t += stepGap;
    }

    waves.sort((a, b) => a[0] - b[0] || a[1] - b[1]);

    // Default inventory allows mode rules (up to 7 of any allowed species)
    const inv = {};
    for (const id of allSpeciesIds) inv[id] = 7;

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
