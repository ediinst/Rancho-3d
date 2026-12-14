import * as THREE from 'three';
import { BLOCK_MATERIALS } from '../world/farmingAndBuilding.js';
import { WELL_STATES } from '../world/well.js';
import { BRAIN_SECTIONS } from '../brain/brainLogic.js';
import { collectSensoryPerception } from '../world/sensorySystem.js';
import { EconomyStore } from '../world/economy.js';
import { WorldGridManager } from '../world/gridLogic.js';

export const CAMERA_PRESETS = {
  overview: { pos: [16, 13, 18], target: [2, 0.8, 3], hideRoof: false },
  shop: { pos: [13, 7, 7], target: [8, 1.2, 0], hideRoof: false },
  farm: { pos: [7.5, 6.5, -1.5], target: [3, 0.2, -4], hideRoof: false },
  well: { pos: [4.2, 3.2, 12.2], target: [0.5, 1.0, 8.5], hideRoof: false },
  character: { pos: [5.5, 3.5, 5.5], target: [3.4, 1.05, 3.2], hideRoof: false },
};

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function createHudController({
  camera,
  controls,
  house,
  well,
  shop,
  farmAndBuild,
  terrain,
  sound,
  characterController,
  brainOrchestrator,
  economy,
  autonomy,
  initialAiConfig,
  onQualityChange,
  onPersist,
  onPersistBrain,
  onSaveAiConfig,
}) {
  const hudWater = document.getElementById('hud-water');
  const hudFarmSize = document.getElementById('hud-farm-size');
  const hudBlocks = document.getElementById('hud-blocks');
  const hudMoney = document.getElementById('hud-money');
  const hudAutonomy = document.getElementById('hud-autonomy');
  const toastEl = document.getElementById('toast-banner');
  const subtoolBar = document.getElementById('subtool-bar');
  const btnRoof = document.getElementById('btn-roof-toggle');
  const btnAudio = document.getElementById('btn-audio-toggle');
  const btnSettings = document.getElementById('btn-settings');
  const settingsModal = document.getElementById('settings-modal');
  const btnCloseSettings = document.getElementById('btn-close-settings');
  const selectQuality = document.getElementById('select-quality');
  const chkShadows = document.getElementById('chk-shadows');
  const btnExportJson = document.getElementById('btn-export-json');
  const inputImportJson = document.getElementById('input-import-json');
  const btnResetWorld = document.getElementById('btn-reset-world');

  // Elementos da Mente / Diálogo / Aprendizado
  const btnBrainToggle = document.getElementById('btn-brain-toggle');
  const dialoguePanel = document.getElementById('dialogue-panel');
  const dlgName = document.getElementById('dlg-name');
  const dlgTone = document.getElementById('dlg-tone');
  const dlgSourceBadge = document.getElementById('dlg-source-badge');
  const dlgExpression = document.getElementById('dlg-expression');
  const dlgSpeech = document.getElementById('dlg-speech');
  const dialogueForm = document.getElementById('dialogue-form');
  const dlgInput = document.getElementById('dlg-input');
  const btnDlgObserve = document.getElementById('btn-dlg-observe');

  const btnOpenBrainModal = document.getElementById('btn-open-brain-modal');
  const brainModal = document.getElementById('brain-modal');
  const btnCloseBrainModal = document.getElementById('btn-close-brain-modal');
  const brainVitals = document.getElementById('brain-vitals');
  const brainLearningBox = document.getElementById('brain-learning-box');
  const brainSectionsBox = document.getElementById('brain-sections-box');
  const btnExportBrain = document.getElementById('btn-export-brain');
  const inputImportBrain = document.getElementById('input-import-brain');
  const btnResetBrain = document.getElementById('btn-reset-brain');

  const selectAiProvider = document.getElementById('select-ai-provider');
  const inputAiKey = document.getElementById('input-ai-key');
  const chkApiLearningOnly = document.getElementById('chk-api-learning-only');

  if (initialAiConfig) {
    selectAiProvider.value = initialAiConfig.provider || 'gemini';
    inputAiKey.value = initialAiConfig.apiKey || '';
    chkApiLearningOnly.checked = initialAiConfig.apiOnlyForLearning !== false;
  }

  let activeMode = 'explore';
  let farmAction = 'water';
  let buildAction = 'place';
  let selectedBlockMat = 'wood';
  let toastTimer = null;

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 2600);
  }

  function updateCounters() {
    hudWater.textContent = `${well.machine.waterLiters} L`;
    const m = farmAndBuild.manager;
    hudFarmSize.textContent = `${m.farmCols}×${m.farmRows} (${m.plots.size})`;
    hudBlocks.textContent = `${m.blocks.size}`;
    if (hudMoney) hudMoney.textContent = `R$ ${Math.floor(economy?.money || 0)}`;
  }

  function syncAutonomy() {
    if (hudAutonomy) hudAutonomy.textContent = autonomy?.status || 'Observando o terreno';
    updateCounters();
  }
  function renderDialogueAndBrain() {
    const brain = brainOrchestrator.brain;
    const name = brain.sections.identidade?.nome_proprio;
    dlgName.textContent = name || 'Habitante (sem nome)';

    const turn = brainOrchestrator.lastTurn;
    if (turn && turn.aba_dialogo) {
      const dlg = turn.aba_dialogo;
      dlgTone.textContent = dlg.tom_de_voz || 'calmo';
      dlgExpression.textContent = `Expressão: ${dlg.expressao_facial || 'olhar atento'}`;
      dlgSpeech.textContent = dlg.fala ? `"${dlg.fala}"` : '(Em silêncio, apenas observando)';
      dlgSourceBadge.textContent = brainOrchestrator.lastSource === 'api' ? 'Aprendizado IA' : 'Mente Local';
      dlgSourceBadge.classList.toggle('api', brainOrchestrator.lastSource === 'api');
    }

    // Atualiza painel oculto se estiver aberto
    if (!brainModal.classList.contains('hidden')) {
      const p = characterController.physicalState;
      brainVitals.innerHTML = `
        <div class="vital-item"><strong>Energia:</strong> ${Math.round(p.energia)}%</div>
        <div class="vital-item"><strong>Sede:</strong> ${Math.round(p.sede)}%</div>
        <div class="vital-item"><strong>Fome:</strong> ${Math.round(p.fome)}%</div>
        <div class="vital-item"><strong>Humor:</strong> ${escapeHtml(p.humor)}</div>
      `;

      const learn = turn?.menu_oculto_aprendizado;
      if (learn) {
        const stepsHtml = (learn.como_chegou_nesse_aprendizado || [])
          .map((s) => `<li>${escapeHtml(s)}</li>`)
          .join('');
        brainLearningBox.innerHTML = `
          <div><strong>Novo aprendizado:</strong> ${learn.houve_novo_aprendizado ? 'Sim' : 'Não (usou memória)'} (${escapeHtml(learn.nivel_de_certeza || '—')})</div>
          <div><strong>Resumo:</strong> ${escapeHtml(learn.resumo_do_que_aprendeu)}</div>
          <div><strong>Categoria:</strong> ${escapeHtml(learn.categoria)}</div>
          <div><strong>Motivação:</strong> ${escapeHtml(learn.por_que_aprendeu)}</div>
          <ul>${stepsHtml}</ul>
        `;
      } else {
        brainLearningBox.textContent = 'Nenhum raciocínio registrado ainda.';
      }

      const secHtml = BRAIN_SECTIONS.map((sec) => {
        const entries = Object.entries(brain.sections[sec] || {});
        if (entries.length === 0) return `<div><strong>${sec}:</strong> <em>(vazio)</em></div>`;
        const items = entries
          .map(([k, v]) => `<li><code>${escapeHtml(k)}</code>: ${escapeHtml(v)}</li>`)
          .join('');
        return `<div><strong>${sec}:</strong><ul>${items}</ul></div>`;
      }).join('');
      brainSectionsBox.innerHTML = secHtml;
    }
  }

  async function triggerBrainTurn(userMessage = '') {
    if (brainOrchestrator.isThinking) return;
    dlgTone.textContent = 'pensando...';
    const { sensory, sensoryText } = collectSensoryPerception({
      characterPos: characterController.root.position,
      cameraPos: camera.position,
      well,
      farmAndBuild,
      economy,
      autonomy,
    });
    const outcome = await brainOrchestrator.processTurn({
      sensory,
      sensoryText,
      physicalState: characterController.physicalState,
      physicalText: characterController.getPhysicalText(),
      userMessage,
    });
    if (!outcome) return;

    const { result, usedApi, apiError } = outcome;
    // O diálogo não controla o corpo; a locomoção pertence ao planejador autônomo.
    onPersistBrain();
    renderDialogueAndBrain();

    if (apiError) {
      showToast(`IA indisponível (${apiError}); respondeu com a mente local.`);
    } else if (usedApi && result.edicao_cerebro?.alterou_cerebro) {
      showToast('Aprendeu algo novo via IA e salvou no cérebro!');
    }
  }

  dialogueForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = dlgInput.value.trim();
    if (!text) return;
    dlgInput.value = '';
    sound.playTap();
    triggerBrainTurn(text);
  });

  btnDlgObserve.addEventListener('click', () => {
    sound.playTap();
    triggerBrainTurn('');
  });

  btnBrainToggle.addEventListener('click', () => {
    const isHidden = dialoguePanel.classList.toggle('hidden');
    btnBrainToggle.classList.toggle('active', !isHidden);
    sound.playTap();
  });

  btnOpenBrainModal.addEventListener('click', () => {
    brainModal.classList.remove('hidden');
    renderDialogueAndBrain();
  });
  btnCloseBrainModal.addEventListener('click', () => brainModal.classList.add('hidden'));
  brainModal.addEventListener('click', (e) => {
    if (e.target === brainModal) brainModal.classList.add('hidden');
  });

  btnExportBrain.addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(brainOrchestrator.brain.exportState(), null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cerebro-personagem.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Cérebro exportado em JSON!');
  });

  inputImportBrain.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      brainOrchestrator.brain.importState(parsed);
      onPersistBrain();
      renderDialogueAndBrain();
      showToast('Cérebro importado com sucesso!');
    } catch (err) {
      showToast(err.message || 'Erro ao importar cérebro.');
    } finally {
      inputImportBrain.value = '';
    }
  });

  btnResetBrain.addEventListener('click', () => {
    brainOrchestrator.brain.reset();
    brainOrchestrator.lastTurn = null;
    onPersistBrain();
    renderDialogueAndBrain();
    showToast('Cérebro reiniciado.');
  });

  const syncAiSettings = () => {
    const nextCfg = {
      provider: selectAiProvider.value,
      apiKey: inputAiKey.value.trim(),
      apiOnlyForLearning: chkApiLearningOnly.checked,
    };
    brainOrchestrator.setConfig(nextCfg);
    onSaveAiConfig(nextCfg);
  };
  selectAiProvider.addEventListener('change', syncAiSettings);
  inputAiKey.addEventListener('change', syncAiSettings);
  chkApiLearningOnly.addEventListener('change', syncAiSettings);

  function renderSubtools() {
    subtoolBar.innerHTML = '';
    if (activeMode === 'explore') {
      subtoolBar.classList.add('hidden');
      return;
    }
    subtoolBar.classList.remove('hidden');

    if (activeMode === 'well') {
      const btnWell = document.createElement('button');
      btnWell.type = 'button';
      btnWell.className = 'sub-btn active';
      const s = well.machine.state;
      btnWell.textContent =
        s === WELL_STATES.IDLE_TOP
          ? '⬇️ Descer Balde no Poço'
          : s === WELL_STATES.READY_TO_COLLECT
          ? '💧 Coletar +10L de Água'
          : '⏳ Puxando água...';
      btnWell.addEventListener('click', () => {
        const res = well.trigger();
        sound.playSplash();
        if (res.action === 'collected') {
          showToast(`+10L coletados! Total: ${res.totalLiters}L`);
          onPersist();
        } else if (res.action === 'lowering') {
          showToast('Descendo balde até a água...');
        }
        updateCounters();
        renderSubtools();
      });
      subtoolBar.appendChild(btnWell);
    } else if (activeMode === 'farm') {
      const actions = [
        ['water', '💧 Regar (2L)'],
        ['crop', '🌱 Plantar Muda'],
        ['tree', '🌳 Plantar Árvore'],
      ];
      actions.forEach(([id, label]) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `sub-btn ${farmAction === id ? 'active' : ''}`;
        b.textContent = label;
        b.addEventListener('click', () => {
          farmAction = id;
          sound.playTap();
          renderSubtools();
        });
        subtoolBar.appendChild(b);
      });

      const expandEast = document.createElement('button');
      expandEast.type = 'button';
      expandEast.className = 'sub-btn';
      expandEast.textContent = '➕ Expandir (+Coluna)';
      expandEast.addEventListener('click', () => {
        const info = farmAndBuild.expandFarm('east');
        sound.playPlant();
        updateCounters();
        onPersist();
        showToast(`Plantio expandido para ${info.cols}×${info.rows} (${info.total} lotes)`);
      });
      subtoolBar.appendChild(expandEast);

      const expandSouth = document.createElement('button');
      expandSouth.type = 'button';
      expandSouth.className = 'sub-btn';
      expandSouth.textContent = '➕ Expandir (+Linha)';
      expandSouth.addEventListener('click', () => {
        const info = farmAndBuild.expandFarm('south');
        sound.playPlant();
        updateCounters();
        onPersist();
        showToast(`Plantio expandido para ${info.cols}×${info.rows} (${info.total} lotes)`);
      });
      subtoolBar.appendChild(expandSouth);
    } else if (activeMode === 'build') {
      Object.entries(BLOCK_MATERIALS).forEach(([id, info]) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `sub-btn ${buildAction === 'place' && selectedBlockMat === id ? 'active' : ''}`;
        b.textContent = info.label;
        b.addEventListener('click', () => {
          buildAction = 'place';
          selectedBlockMat = id;
          sound.playTap();
          renderSubtools();
        });
        subtoolBar.appendChild(b);
      });

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = `sub-btn ${buildAction === 'remove' ? 'active' : ''}`;
      removeBtn.textContent = '🗑️ Remover Bloco';
      removeBtn.addEventListener('click', () => {
        buildAction = 'remove';
        sound.playTap();
        renderSubtools();
      });
      subtoolBar.appendChild(removeBtn);
    }
  }

  document.querySelectorAll('.mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeMode = btn.dataset.mode;
      document.querySelectorAll('.mode-btn').forEach((b) => {
        const isOn = b === btn;
        b.classList.toggle('active', isOn);
        b.setAttribute('aria-selected', String(isOn));
      });
      sound.playTap();
      // Oculta painel de diálogo quando seleciona subferramentas para não sobrepor no celular
      if (activeMode !== 'explore') {
        dialoguePanel.classList.add('hidden');
        btnBrainToggle.classList.remove('active');
      }
      renderSubtools();
      if (activeMode === 'farm') showToast('Toque em qualquer lote da grade para agir.');
      if (activeMode === 'build') showToast('Toque no terreno ou em outro bloco para construir.');
      if (activeMode === 'well') focusCamera('well');
    });
  });

  function focusCamera(key) {
    const preset = CAMERA_PRESETS[key];
    if (!preset) return;
    if (key === 'character') {
      const cp = characterController.root.position;
      camera.position.set(cp.x + 2.1, cp.y + 2.1, cp.z + 2.2);
      controls.target.set(cp.x, cp.y + 1.05, cp.z);
    } else {
      camera.position.set(...preset.pos);
      controls.target.set(...preset.target);
    }
    controls.update();
    if (house) {
      house.setRoofVisible(!preset.hideRoof);
      btnRoof?.classList.toggle('active', !house.isRoofVisible());
    }

    document.querySelectorAll('.chip-btn').forEach((c) => {
      c.classList.toggle('active', c.dataset.cam === key);
    });
  }

  document.querySelectorAll('.chip-btn').forEach((chip) => {
    chip.addEventListener('click', () => {
      sound.playTap();
      focusCamera(chip.dataset.cam);
    });
  });

  if (house) {
    btnRoof.addEventListener('click', () => {
      const next = !house.isRoofVisible();
      house.setRoofVisible(next);
      btnRoof.classList.toggle('active', !next);
      sound.playTap();
      showToast(next ? 'Telhado visível' : 'Telhado oculto (visão interna)');
    });
  } else {
    btnRoof?.classList.add('hidden');
  }

  btnAudio.addEventListener('click', () => {
    const on = sound.unlockAndToggle();
    btnAudio.textContent = on ? '🔊' : '🔇';
    btnAudio.classList.toggle('active', on);
    if (on) sound.playTap();
  });

  btnSettings.addEventListener('click', () => settingsModal.classList.remove('hidden'));
  btnCloseSettings.addEventListener('click', () => settingsModal.classList.add('hidden'));
  settingsModal.addEventListener('click', (e) => {
    if (e.target === settingsModal) settingsModal.classList.add('hidden');
  });

  const applyGraphics = () => {
    onQualityChange(selectQuality.value, chkShadows.checked);
  };
  selectQuality.addEventListener('change', applyGraphics);
  chkShadows.addEventListener('change', applyGraphics);

  btnExportJson.addEventListener('click', () => {
    const payload = {
      schemaVersion: 2,
      world: {
        grid: farmAndBuild.manager.exportState(),
        waterLiters: well.machine.waterLiters,
      },
      economy: economy.exportState(),
      autonomy: autonomy.exportState(),
      character: {
        position: {
          x: characterController.root.position.x,
          y: characterController.root.position.y,
          z: characterController.root.position.z,
        },
        physicalState: { ...characterController.physicalState },
      },
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'rancho-3d-backup.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Backup JSON exportado!');
  });

  inputImportJson.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (parsed.schemaVersion === 2) {
        if (!parsed.world?.grid || parsed.world.grid.schemaVersion !== 1) throw new Error('Grade do backup inválida.');
        const validatedGrid = new WorldGridManager();
        validatedGrid.importState(parsed.world.grid);
        const validatedEconomy = new EconomyStore(parsed.economy);
        if (parsed.autonomy?.schemaVersion !== 1) throw new Error('Estado de autonomia inválido.');
        const water = Number(parsed.world.waterLiters);
        if (!Number.isFinite(water) || water < 0 || water > 100000) throw new Error('Quantidade de água inválida.');
        const position = parsed.character?.position;
        const needs = parsed.character?.physicalState;
        if (!position || !['x', 'y', 'z'].every((key) => Number.isFinite(Number(position[key]))) || Math.abs(Number(position.x)) > 50 || Math.abs(Number(position.z)) > 50 || Math.abs(Number(position.y)) > 5) throw new Error('Posição do personagem inválida.');
        if (!needs || !['energia', 'sede', 'fome'].every((key) => Number.isFinite(Number(needs[key])) && Number(needs[key]) >= 0 && Number(needs[key]) <= 100)) throw new Error('Necessidades do personagem inválidas.');

        farmAndBuild.manager.importState(validatedGrid.exportState());
        economy.importState(validatedEconomy.exportState());
        autonomy.importState(parsed.autonomy);
        well.machine.reset();
        well.machine.waterLiters = water;
        characterController.root.position.set(Number(position.x), Number(position.y), Number(position.z));
        characterController.targetPos = null;
        characterController.physicalState.energia = Number(needs.energia);
        characterController.physicalState.sede = Number(needs.sede);
        characterController.physicalState.fome = Number(needs.fome);
        if (typeof needs.humor === 'string') characterController.physicalState.humor = needs.humor.slice(0, 40);
      } else if (parsed.schemaVersion === 1 && Array.isArray(parsed.plots) && Array.isArray(parsed.blocks)) {
        // Compatibilidade explícita com backups antigos: o mundo é migrado, mas a economia atual é preservada.
        const validatedGrid = new WorldGridManager();
        validatedGrid.importState(parsed);
        farmAndBuild.manager.importState(validatedGrid.exportState());
        if (typeof parsed.waterLiters === 'number' && Number.isFinite(parsed.waterLiters)) {
          well.machine.reset();
          well.machine.waterLiters = Math.max(0, parsed.waterLiters);
        }
      } else {
        throw new Error('Versão de backup não suportada.');
      }
      farmAndBuild.syncPlotsVisuals();
      farmAndBuild.syncBlocksVisuals();
      updateCounters();
      syncAutonomy();
      onPersist();
      showToast('Backup do mundo, economia e personagem importado!');
      settingsModal.classList.add('hidden');
    } catch (err) {
      showToast(err.message || 'Erro ao importar JSON.');
    } finally {
      inputImportJson.value = '';
    }
  });

  btnResetWorld.addEventListener('click', () => {
    farmAndBuild.manager.blocks.clear();
    farmAndBuild.manager.farmOriginX = 2;
    farmAndBuild.manager.farmOriginZ = -5;
    farmAndBuild.manager.initDefaultFarm();
    well.machine.reset();
    economy.reset();
    characterController.root.position.set(3.4, 0, 3.2);
    characterController.targetPos = null;
    characterController.physicalState.energia = 100;
    characterController.physicalState.sede = 18;
    characterController.physicalState.fome = 18;
    characterController.physicalState.humor = 'curioso';
    farmAndBuild.syncPlotsVisuals();
    farmAndBuild.syncBlocksVisuals();
    autonomy.reset();
    updateCounters();
    syncAutonomy();
    showToast('Mundo reiniciado: terreno vazio, armazém, poço e R$ 120.');
    settingsModal.classList.add('hidden');
  });

  // Raycasting por toque
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const canvas = document.getElementById('scene-canvas');
  let downPos = null;

  canvas.addEventListener('pointerdown', (e) => {
    downPos = { x: e.clientX, y: e.clientY };
  });

  canvas.addEventListener('pointerup', (e) => {
    if (!downPos) return;
    const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
    downPos = null;
    if (dist > 10) return;

    const rect = canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);

    if (activeMode === 'explore') {
      const charHits = raycaster.intersectObject(characterController.root, true);
      if (charHits.length > 0) {
        dialoguePanel.classList.remove('hidden');
        btnBrainToggle.classList.add('active');
        sound.playTap();
        triggerBrainTurn('');
      }
      return;
    }

    if (activeMode === 'well') {
      const hits = raycaster.intersectObject(well.group, true);
      if (hits.length > 0) {
        const res = well.trigger();
        sound.playSplash();
        if (res.action === 'collected') {
          showToast(`+10L coletados! Total: ${res.totalLiters}L`);
          onPersist();
        }
        updateCounters();
        renderSubtools();
      }
      return;
    }

    if (activeMode === 'farm') {
      const hits = raycaster.intersectObjects(farmAndBuild.getInteractablePlots(), false);
      if (hits.length === 0) return;
      const { plotGx, plotGz } = hits[0].object.userData;
      if (farmAction === 'water') {
        if (!well.consumeWater(2)) {
          showToast('Sem água suficiente! Pegue água no poço.');
          return;
        }
        farmAndBuild.manager.waterPlot(plotGx, plotGz);
        sound.playSplash();
      } else {
        farmAndBuild.manager.plantAt(plotGx, plotGz, farmAction);
        sound.playPlant();
      }
      farmAndBuild.syncPlotsVisuals();
      updateCounters();
      onPersist();
      return;
    }

    if (activeMode === 'build') {
      const blockMeshes = farmAndBuild.getInteractableBlocks();
      if (buildAction === 'remove') {
        const bHits = raycaster.intersectObjects(blockMeshes, false);
        if (bHits.length > 0) {
          const { blockGx, blockGy, blockGz } = bHits[0].object.userData;
          farmAndBuild.manager.removeBlock(blockGx, blockGy, blockGz);
          farmAndBuild.syncBlocksVisuals();
          sound.playPlace();
          updateCounters();
          onPersist();
        }
        return;
      }

      const targets = [...blockMeshes, terrain];
      const hits = raycaster.intersectObjects(targets, false);
      if (hits.length > 0) {
        const hit = hits[0];
        const normal = hit.face?.normal || new THREE.Vector3(0, 1, 0);
        const pos = hit.point.clone().addScaledVector(normal, 0.45);
        const gx = Math.floor(pos.x);
        const gy = Math.max(0, Math.floor(pos.y));
        const gz = Math.floor(pos.z);
        const res = farmAndBuild.manager.placeBlock(gx, gy, gz, selectedBlockMat);
        if (!res.ok) {
          showToast(res.reason);
          return;
        }
        farmAndBuild.syncBlocksVisuals();
        sound.playPlace();
        updateCounters();
        onPersist();
      }
    }
  });

  updateCounters();
  syncAutonomy();
  renderSubtools();
  renderDialogueAndBrain();

  return {
    updateCounters,
    syncAutonomy,
    triggerBrainTurn,
    syncWellButton() {
      if (activeMode === 'well') renderSubtools();
    },
  };
}
