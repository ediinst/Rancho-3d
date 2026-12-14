import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createTextureLibrary } from './graphics/textures.js';
import { createEnvironment } from './world/environment.js';
import { createWaterWell } from './world/well.js';
import { createShop } from './world/shop.js';
import { EconomyStore } from './world/economy.js';
import { AutonomyEngine } from './world/autonomy.js';
import { createFarmingAndBuildingSystem } from './world/farmingAndBuilding.js';
import { createAnatomicalCharacterShell } from './entities/characterShell.js';
import { CharacterController } from './entities/characterController.js';
import { BrainMemoryStore, HybridBrainOrchestrator } from './brain/brainLogic.js';
import { createHudController, CAMERA_PRESETS } from './ui/hud.js';
import { SoundEngine } from './utils/audio.js';

const STORAGE_KEY = 'rancho_3d_state_v2';
const BRAIN_STORAGE_KEY = 'rancho_3d_brain_v2';
const AI_CFG_KEY = 'rancho_3d_ai_cfg_v1';

function loadJson(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveJson(key, payload) {
  try {
    localStorage.setItem(key, JSON.stringify(payload));
  } catch {
    // Modo privado ou sem cota no Safari
  }
}

function initApp() {
  const canvas = document.getElementById('scene-canvas');
  const loadingOverlay = document.getElementById('loading-overlay');
  const loadingStatus = document.getElementById('loading-status');
  const loadingBar = document.getElementById('loading-bar');
  const errorOverlay = document.getElementById('error-overlay');
  const errorMessage = document.getElementById('error-message');

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
  } catch (err) {
    loadingOverlay.classList.add('hidden');
    errorOverlay.classList.remove('hidden');
    errorMessage.textContent = `Falha ao iniciar WebGL: ${err.message}`;
    return;
  }

  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setSize(window.innerWidth, window.innerHeight);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.15, 320);
  camera.position.set(...CAMERA_PRESETS.character.pos);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.maxPolarAngle = Math.PI * 0.485;
  controls.minDistance = 1.8;
  controls.maxDistance = 58;
  controls.target.set(...CAMERA_PRESETS.character.target);
  controls.update();
  controls.touches = {
    ONE: THREE.TOUCH.ROTATE,
    TWO: THREE.TOUCH.DOLLY_PAN,
  };

  const textures = createTextureLibrary((ratio, label) => {
    loadingBar.style.width = `${Math.round(ratio * 70)}%`;
    loadingStatus.textContent = label;
  });

  loadingStatus.textContent = 'Montando terreno, armazém e poço...';
  loadingBar.style.width = '82%';

  const env = createEnvironment(scene, textures, 'high');
  const saved = loadJson(STORAGE_KEY);
  const well = createWaterWell(
    scene,
    textures,
    new THREE.Vector3(0.5, 0, 8.5),
    typeof saved?.world?.waterLiters === 'number' ? saved.world.waterLiters : 0
  );
  const shop = createShop(scene, new THREE.Vector3(8, 0, 0));
  const farmAndBuild = createFarmingAndBuildingSystem(scene, textures);

  if (saved?.world?.grid) {
    try {
      farmAndBuild.manager.importState(saved.world.grid);
      farmAndBuild.syncPlotsVisuals();
      farmAndBuild.syncBlocksVisuals();
    } catch {
      // Mantém o terreno vazio se o estado salvo estiver corrompido.
    }
  }

  loadingStatus.textContent = 'Despertando consciência e corpo anatômico...';
  loadingBar.style.width = '95%';

  const characterShell = createAnatomicalCharacterShell(scene, new THREE.Vector3(3.4, 0, 3.2));
  const characterController = new CharacterController(characterShell);
  characterShell.root.visible = true;
  if (!characterShell.root.parent || characterShell.root.children.length < 8) throw new Error('O habitante não foi anexado corretamente à cena 3D.');
  if (saved?.character?.position) {
    const p = saved.character.position;
    if ([p.x, p.y, p.z].every((value) => Number.isFinite(Number(value)))) {
      characterShell.root.position.set(Number(p.x), Number(p.y), Number(p.z));
    }
  }
  if (saved?.character?.physicalState) {
    const p = saved.character.physicalState;
    for (const key of ['energia', 'sede', 'fome']) {
      const value = Number(p[key]);
      if (Number.isFinite(value)) characterController.physicalState[key] = Math.max(0, Math.min(100, value));
    }
    if (typeof p.humor === 'string') characterController.physicalState.humor = p.humor.slice(0, 40);
  }

  const brainStore = new BrainMemoryStore();
  const savedBrain = loadJson(BRAIN_STORAGE_KEY);
  if (savedBrain) {
    try {
      brainStore.importState(savedBrain);
    } catch {
      // Inicia cérebro limpo se corrompido
    }
  }

  const brainOrchestrator = new HybridBrainOrchestrator(brainStore);
  let economy;
  try {
    economy = new EconomyStore(saved?.economy || null);
  } catch {
    economy = new EconomyStore();
  }
  let autonomy = null;

  const persistWorld = () => {
    saveJson(STORAGE_KEY, {
      schemaVersion: 2,
      world: {
        grid: farmAndBuild.manager.exportState(),
        waterLiters: well.machine.waterLiters,
      },
      economy: economy.exportState(),
      autonomy: autonomy?.exportState() || null,
      character: {
        position: {
          x: characterController.root.position.x,
          y: characterController.root.position.y,
          z: characterController.root.position.z,
        },
        physicalState: { ...characterController.physicalState },
      },
    });
  };

  autonomy = new AutonomyEngine({
    economy,
    characterController,
    well,
    farmAndBuild,
    shop,
    onPersist: persistWorld,
    onStateChange: () => hud?.syncAutonomy?.(),
  });
  if (saved?.autonomy) {
    try {
      autonomy.importState(saved.autonomy);
    } catch {
      // A autonomia inicia em estado seguro se o save antigo estiver incompatível.
    }
  }
  const savedAiCfg = loadJson(AI_CFG_KEY) || { provider: 'gemini', apiKey: '', apiOnlyForLearning: true };
  brainOrchestrator.setConfig(savedAiCfg);

  window.__RANCHO_DEBUG__ = {
    characterMetadata: characterShell.getMetadata(),
    farmCols: () => farmAndBuild.manager.farmCols,
    farmRows: () => farmAndBuild.manager.farmRows,
    money: () => economy.money,
    inventory: () => ({ ...economy.inventory }),
    autonomy: () => autonomy,
    shop,
    brainSections: () => brainStore.sections,
  };

  const sound = new SoundEngine();

  function applyQuality(preset, shadowsEnabled) {
    const maxDpr = window.devicePixelRatio || 1;
    const dprMap = {
      low: Math.min(1, maxDpr),
      medium: Math.min(1.5, maxDpr),
      high: Math.min(2, maxDpr),
      ultra: Math.min(2.5, maxDpr),
    };
    renderer.setPixelRatio(dprMap[preset] ?? Math.min(2, maxDpr));
    renderer.shadowMap.enabled = Boolean(shadowsEnabled);
    env.setQuality(preset, shadowsEnabled);
  }

  applyQuality('high', true);

  let hud = null;
  hud = createHudController({
    camera,
    controls,
    house: null,
    well,
    shop,
    farmAndBuild,
    terrain: env.terrain,
    sound,
    characterController,
    brainOrchestrator,
    economy,
    autonomy,
    initialAiConfig: savedAiCfg,
    onQualityChange: applyQuality,
    onPersist: persistWorld,
    onPersistBrain: () => {
      saveJson(BRAIN_STORAGE_KEY, brainStore.exportState());
    },
    onSaveAiConfig: (cfg) => {
      saveJson(AI_CFG_KEY, cfg);
    },
  });

  loadingBar.style.width = '100%';
  setTimeout(() => {
    loadingOverlay.classList.add('hidden');
    // Primeiro despertar autônomo (local, sem gastar API desnecessariamente)
    hud.triggerBrainTurn('');
  }, 180);

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  let lastTime = performance.now();
  let elapsed = 0;
  let persistTimer = 0;
  let paused = false;
  let prevWellState = well.machine.state;

  const handleVisibility = () => {
    paused = document.hidden;
    if (paused) persistWorld();
    else lastTime = performance.now();
  };
  document.addEventListener('visibilitychange', handleVisibility);
  window.addEventListener('pagehide', () => {
    persistWorld();
    paused = true;
  });

  function animate(now) {
    requestAnimationFrame(animate);
    if (paused) return;

    const rawDt = (now - lastTime) / 1000;
    lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0), 0.05);
    elapsed += dt;

    controls.update();
    env.update(elapsed);
    well.update(dt, elapsed);
    farmAndBuild.update(dt, elapsed);
    characterController.update(dt, elapsed);
    autonomy.update(dt);
    persistTimer += dt;
    if (persistTimer >= 15) {
      persistTimer = 0;
      persistWorld();
    }

    if (well.machine.state !== prevWellState) {
      prevWellState = well.machine.state;
      hud.syncWellButton();
    }

    renderer.render(scene, camera);
  }

  requestAnimationFrame(animate);
}

document.getElementById('btn-retry-init')?.addEventListener('click', () => {
  window.location.reload();
});

initApp();
