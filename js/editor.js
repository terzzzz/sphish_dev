// File: js/editor.js
// Summary: Optional Game Editor & Dev Tools module for Animals vs. Tycoons.
//          Delete this file before production deployment to completely remove
//          the bottom-left Game Editor button, Puzzle Builder, Stage Selector,
//          Sandbox, and Solution Loader from the live game.

(function () {
  'use strict';

  let solutionsLoaded = false;

  function ensureSolutionsScript() {
    if (solutionsLoaded || window.StageSolutions) { solutionsLoaded = true; return; }
    solutionsLoaded = true;
    const sc = document.createElement('script');
    sc.src = './js/stage_solutions.js';
    sc.async = true;
    document.head.appendChild(sc);
  }

  function mountMenuButton(container, onClick) {
    if (!container) return null;
    const btn = document.createElement('button');
    btn.id = 'btnMenuEditor';
    btn.type = 'button';
    btn.className = 'editor-corner-btn';
    btn.title = 'Open Game Editor Mode (Remove js/editor.js before deployment)';
    btn.textContent = '🛠️ Game Editor';
    btn.onclick = () => {
      ensureSolutionsScript();
      if (typeof onClick === 'function') onClick();
    };
    container.appendChild(btn);
    return btn;
  }

  function init(api) {
    ensureSolutionsScript();
    const host = document.getElementById('editorControlsHost');
    if (!host) return null;

    host.innerHTML =
      `<button id="edBtnModeToggle" class="mode-pill" type="button" title="Switch Basic / Advanced rules in Editor">🌿 Basic</button>` +
      `<select id="stageSelect" aria-label="Stage"></select>` +
      `<button id="btnPuzzleBuilder" class="warn" type="button" title="Open 100-Stage Puzzle Builder">🛠️ Puzzle Builder</button>` +
      `<button id="btnSolution" type="button" title="Load Verified Solution (Stages 1–60)">💡 Solution</button>` +
      `<button id="edBtnLog" type="button">📋 Log</button>`;

    const sel = document.getElementById('stageSelect');
    const btnPb = document.getElementById('btnPuzzleBuilder');
    const btnSol = document.getElementById('btnSolution');
    const btnMode = document.getElementById('edBtnModeToggle');
    const btnLog = document.getElementById('edBtnLog');

    function populateStageSelect() {
      const stages = api.refreshStages();
      sel.innerHTML = '';
      const grps = [
        { max: 10, el: Object.assign(document.createElement('optgroup'), { label: 'Stages 1–10 (Deploy Cap 4)' }) },
        { max: 20, el: Object.assign(document.createElement('optgroup'), { label: 'Stages 11–20 (Deploy Cap 5)' }) },
        { max: 30, el: Object.assign(document.createElement('optgroup'), { label: 'Stages 21–30 (Deploy Cap 6)' }) },
        { max: 40, el: Object.assign(document.createElement('optgroup'), { label: 'Stages 31–40 (Deploy Cap 7)' }) },
        { max: 50, el: Object.assign(document.createElement('optgroup'), { label: 'Stages 41–50 (Deploy Cap 8)' }) },
        { max: 100, el: Object.assign(document.createElement('optgroup'), { label: 'Stages 51–100 (Deploy Cap 9)' }) }
      ];
      const sbGrp = Object.assign(document.createElement('optgroup'), { label: 'Free Play' });

      stages.forEach((s, i) => {
        const o = document.createElement('option');
        o.value = i;
        if (s.isSandbox) {
          o.textContent = '🧪 ' + s.name;
          sbGrp.appendChild(o);
        } else {
          o.textContent = `Stage ${s.stageNum} (${s.waves.length} foes)` + (s.isCustom ? ' ★' : '');
          const target = grps.find(g => s.stageNum <= g.max) || grps[grps.length - 1];
          target.el.appendChild(o);
        }
      });
      grps.forEach(g => sel.appendChild(g.el));
      sel.appendChild(sbGrp);
      sel.value = String(api.getStageIndex());
    }

    function syncModeBtn() {
      const adv = api.getGameMode() === 'advanced';
      btnMode.textContent = adv ? '⚡ Advanced (+50% HP)' : '🌿 Basic';
      btnMode.classList.toggle('adv', adv);
    }

    populateStageSelect();
    syncModeBtn();

    sel.onchange = e => api.loadStage(+e.target.value);
    btnMode.onclick = () => {
      api.setEditorRuleMode(api.getGameMode() === 'basic' ? 'advanced' : 'basic');
      syncModeBtn();
    };
    btnLog.onclick = () => {
      const lb = document.getElementById('logBox');
      if (!lb) return;
      lb.classList.toggle('show');
      btnLog.classList.toggle('on', lb.classList.contains('show'));
    };

    const pbApi = window.PuzzleBuilder && window.PuzzleBuilder.initPuzzleBuilder({
      SP: api.SP,
      EN: api.EN,
      FAMS: api.FAMS,
      FCOL: api.FCOL,
      stageManager: api.stageMgr,
      onStagesChanged: populateStageSelect,
      onTestDraft: api.loadDraftStage,
      onSelectStageIndex: idx => api.loadStage(idx),
      getCurrentStageIndex: () => api.getStageIndex()
    });

    btnPb.onclick = () => {
      const open = pbApi && pbApi.toggle();
      btnPb.classList.toggle('on', !!open);
    };
    const pbClose = document.getElementById('pbBtnClose');
    if (pbClose) {
      pbClose.onclick = () => {
        if (pbApi) pbApi.close();
        btnPb.classList.remove('on');
      };
    }

    btnSol.onclick = () => {
      const stageNum = api.getStageIndex() + 1;
      if (!window.StageSolutions || api.isSandboxOrDraft()) {
        api.log('💡 Switch to Campaign Stages 1–60 to load a verified solution.', 'lg-w');
        return;
      }
      const sol = window.StageSolutions.getSolution(stageNum, api.getGameMode());
      if (!sol) {
        api.log(`💡 Verified solutions are stored for Stages ${window.StageSolutions.SOLVED_START}–${window.StageSolutions.SOLVED_END}.`, 'lg-w');
        return;
      }
      if (!sol.verified) {
        api.log(`⚠️ Stage ${stageNum} has no verified solution in ${sol.mode.toUpperCase()} mode.`, 'lg-w');
        return;
      }
      api.applySolutionPlacement(sol);
    };

    return {
      populateStageSelect,
      syncModeBtn,
      syncStageSelect: () => { sel.value = String(api.getStageIndex()); },
      closeBuilder: () => {
        if (pbApi) pbApi.close();
        btnPb.classList.remove('on');
      },
      openBuilderForCurrent: () => {
        if (pbApi) { pbApi.open(api.getStageIndex()); btnPb.classList.add('on'); }
      }
    };
  }

  window.AvTEditor = {
    mountMenuButton,
    init
  };
})();
