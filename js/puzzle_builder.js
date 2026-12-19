// File: js/puzzle_builder.js
// Summary: Self-contained Puzzle Builder & 50-Stage Campaign Persistence module for Animals vs. Tycoons.
//          Lets designers compose human wave schedules, configure per-species animal budgets,
//          inspect human enemy behaviors, test-play drafts live, save into Stage 1–50 (localStorage),
//          and export/import all stages as JSON or copyable JS code.

(function () {
  'use strict';

  const STORAGE_KEY = 'avt_custom_stages_v1';
  const MAX_STAGES = 50;

  function loadCustomMap() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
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

  function cloneStageData(src) {
    return {
      name: src.name || 'Untitled Stage',
      hint: src.hint || '',
      sb: src.sb ? 1 : 0,
      inv: Object.assign({}, src.inv || {}),
      waves: Array.isArray(src.waves) ? src.waves.map(w => [Number(w[0]) || 0, Number(w[1]) || 0, String(w[2] || 'surveyor')]) : []
    };
  }

  function createStageManager(defaultStages, sandboxStage) {
    const customMap = loadCustomMap();
    const defaultsByNum = {};
    defaultStages.forEach((s, idx) => {
      defaultsByNum[idx + 1] = cloneStageData(s);
    });

    function getSlot(num) {
      if (customMap[num]) {
        const d = cloneStageData(customMap[num]);
        d.stageNum = num;
        d.isCustom = true;
        d.isEmpty = false;
        return d;
      }
      if (defaultsByNum[num]) {
        const d = cloneStageData(defaultsByNum[num]);
        d.stageNum = num;
        d.isCustom = false;
        d.isEmpty = false;
        return d;
      }
      return {
        stageNum: num,
        name: `Stage ${num}: (Empty Slot)`,
        hint: 'Unbuilt stage slot — open 🛠️ Puzzle Builder to design waves & animal budget, then save as Stage ' + num + '!',
        sb: 0,
        inv: { common_mantis: 1, common_hedgehog: 1, common_bee: 1 },
        waves: [],
        isCustom: false,
        isEmpty: true
      };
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
      const clean = cloneStageData(data);
      const baseTitle = clean.name.replace(/^Stage\s+\d+\s*:\s*/i, '').trim() || 'Custom Puzzle';
      clean.name = `Stage ${num}: ${baseTitle}`;
      clean.sb = 0;
      clean.waves.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      // Strip zero-count inventory entries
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

    function countBuilt() {
      let c = 0;
      for (let n = 1; n <= MAX_STAGES; n++) {
        if (customMap[n] || defaultsByNum[n]) c++;
      }
      return c;
    }

    function exportAllBuilt() {
      const out = {};
      for (let n = 1; n <= MAX_STAGES; n++) {
        const s = getSlot(n);
        if (!s.isEmpty) {
          out[n] = { name: s.name, hint: s.hint, sb: 0, inv: s.inv, waves: s.waves };
        }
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

    // Builder draft state
    let draft = {
      slot: 6,
      title: 'My Custom Habitat Puzzle',
      hint: 'Plan your placements carefully and counter each incoming tycoon wave!',
      inv: { common_mantis: 2, common_hedgehog: 1, common_bee: 1, common_ox: 1 },
      waves: [
        [1.0, 2, 'surveyor'],
        [3.0, 1, 'contractor'],
        [5.0, 3, 'sprayer']
      ]
    };

    const $b = id => document.getElementById(id);

    function stripStagePrefix(name) {
      return String(name || '').replace(/^Stage\s+\d+\s*:\s*/i, '').replace(/^\(Empty Slot\)$/i, '').trim();
    }

    function populateSlotDropdown() {
      const sel = $b('pbSlotSelect');
      if (!sel) return;
      const prev = Number(sel.value) || draft.slot;
      sel.innerHTML = '';
      for (let n = 1; n <= stageManager.MAX_STAGES; n++) {
        const s = stageManager.getSlot(n);
        const opt = document.createElement('option');
        opt.value = n;
        const badge = s.isCustom ? ' ★' : (!s.isEmpty ? ' ✓' : ' (Empty)');
        const title = s.isEmpty ? '' : ' — ' + stripStagePrefix(s.name);
        opt.textContent = `Stage ${n}${title}${badge}`;
        sel.appendChild(opt);
      }
      sel.value = String(Math.max(1, Math.min(stageManager.MAX_STAGES, prev)));
      draft.slot = Number(sel.value);
      const saveBtn = $b('pbBtnSave');
      if (saveBtn) saveBtn.textContent = `💾 Save as Stage ${draft.slot}`;
      const prog = $b('pbProgress');
      if (prog) prog.textContent = `${stageManager.countBuilt()} / ${stageManager.MAX_STAGES} Stages Built`;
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
      if (sum) sum.textContent = `${totalUnits} animals allowed`;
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
      draft.title = slot.isEmpty ? `Custom Puzzle ${num}` : stripStagePrefix(slot.name);
      draft.hint = slot.isEmpty ? 'Place your animals strategically to repel every wave!' : slot.hint;
      draft.inv = Object.assign({}, slot.inv || {});
      draft.waves = (slot.waves || []).map(w => [Number(w[0]), Number(w[1]), String(w[2])]);

      if ($b('pbSlotSelect')) $b('pbSlotSelect').value = String(num);
      if ($b('pbTitleInput')) $b('pbTitleInput').value = draft.title;
      if ($b('pbHintInput')) $b('pbHintInput').value = draft.hint;
      if ($b('pbBtnSave')) $b('pbBtnSave').textContent = `💾 Save as Stage ${num}`;
      renderWaveList();
      renderInvGrid();
      setStatus(slot.isEmpty ? `Loaded empty slot Stage ${num} — ready to build!` : `Loaded Stage ${num} (${draft.title}) into editor.`, 'ok');
    }

    function buildDraftObject() {
      const title = ($b('pbTitleInput')?.value || '').trim() || `Custom Puzzle ${draft.slot}`;
      const hint = ($b('pbHintInput')?.value || '').trim() || 'Defend the habitat from every incoming developer!';
      draft.title = title;
      draft.hint = hint;
      return {
        name: `Stage ${draft.slot}: ${title}`,
        hint,
        sb: 0,
        inv: Object.assign({}, draft.inv),
        waves: draft.waves.map(w => [Number(w[0]), Number(w[1]), String(w[2])]).sort((a, b) => a[0] - b[0] || a[1] - b[1])
      };
    }

    // Wire enemy select options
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
      const t0 = Math.max(0.5, Math.min(180, Number($b('pbWaveTime').value) || 1));
      const lane = Math.max(0, Math.min(4, Number($b('pbWaveLane').value) || 0));
      const tp = $b('pbWaveEnemy').value || 'surveyor';
      const qty = Math.max(1, Math.min(8, Math.floor(Number($b('pbWaveQty').value) || 1)));
      const gap = Math.max(0.5, Math.min(20, Number($b('pbWaveGap').value) || 1.5));
      for (let i = 0; i < qty; i++) {
        draft.waves.push([Math.round((t0 + i * gap) * 10) / 10, lane, tp]);
      }
      // Advance time input nicely for rapid wave building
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
      setStatus('Cleared animal budget.', 'warn');
    };

    $b('pbBtnInvStarter').onclick = () => {
      draft.inv = { common_chameleon: 1, common_mantis: 2, common_hedgehog: 2, common_bee: 1, common_ox: 1, common_pangolin: 1 };
      renderInvGrid();
      setStatus('Applied balanced Starter Set budget (8 animals).', 'ok');
    };

    $b('pbBtnInvAll1').onclick = () => {
      draft.inv = Object.fromEntries(Object.keys(SP).map(k => [k, 1]));
      renderInvGrid();
      setStatus('Set every species to ×1 (23 animals).', 'ok');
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
      setStatus(`Testing draft "${draft.title}" on the lawn! Place your animals and press ▶ RUN.`, 'ok');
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
        ? (stageManager.hasDefault(num) ? `Reset Stage ${num} back to built-in default.` : `Cleared custom Stage ${num}.`)
        : `Stage ${num} has no custom override to clear.`, 'warn');
    };

    $b('pbBtnExport').onclick = () => {
      const payload = {
        game: 'Animals vs. Tycoons',
        version: 1,
        maxStages: stageManager.MAX_STAGES,
        exportedAt: new Date().toISOString(),
        stages: stageManager.exportAllBuilt()
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `animals_vs_tycoons_stages_${stageManager.countBuilt()}of50.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setStatus(`Exported ${Object.keys(payload.stages).length} stages to JSON file.`, 'ok');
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

    // Initial render
    populateSlotDropdown();
    updateEnemyPreview();
    if ($b('pbTitleInput')) $b('pbTitleInput').value = draft.title;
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
