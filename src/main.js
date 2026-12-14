import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createTextureLibrary } from './graphics/textures.js';
import { createEnvironment } from './world/environment.js';
import { createHouse } from './world/house.js';
import { createWaterWell } from './world/well.js';
import { createFarmingAndBuildingSystem } from './world/farmingAndBuilding.js';
import { createAnatomicalCharacterShell } from './entities/characterShell.js';
import { CharacterController } from './entities/characterController.js';
import { BrainMemoryStore, HybridBrainOrchestrator } from './brain/brainLogic.js';
import { createHudController, CAMERA_PRESETS } from './ui/hud.js';
import { SoundEngine } from './utils/audio.js';

const STORAGE_KEY = 'rancho_3d_state_v1';
const BRAIN_STORAGE_KEY = 'rancho_3d_brain_v1';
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
  camera.position.set(...CAMERA_PRESETS.overview.pos);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.maxPolarAngle = Math.PI * 0.485;
  controls.minDistance = 1.8;
  controls.maxDistance = 58;
  controls.target.set(...CAMERA_PRESETS.overview.target);
  controls.touches = {
    ONE: THREE.TOUCH.ROTATE,
    TWO: THREE.TOUCH.DOLLY_PAN,
  };

  const textures = createTextureLibrary((ratio, label) => {
    loadingBar.style.width = `${Math.round(ratio * 70)}%`;
    loadingStatus.textContent = label;
  });

  loadingStatus.textContent = 'Montando terreno, casa 3D e poço...';
  loadingBar.style.width = '82%';

  const env = createEnvironment(scene, textures, 'high');
  const house = createHouse(scene, textures);
  const saved = loadJson(STORAGE_KEY);
  const well = createWaterWell(
    scene,
    textures,
    new THREE.Vector3(0.5, 0, 8.5),
    typeof saved?.waterLiters === 'number' ? saved.waterLiters : 0
  );
  const farmAndBuild = createFarmingAndBuildingSystem(scene, textures);

  if (saved) {
    try {
      farmAndBuild.manager.importState(saved);
      farmAndBuild.syncPlotsVisuals();
      farmAndBuild.syncBlocksVisuals();
    } catch {
      // Mantém padrão 5x10 se backup salvo estiver corrompido
    }
  }

  loadingStatus.textContent = 'Despertando consciência e corpo anatômico...';
  loadingBar.style.width = '95%';

  const characterShell = createAnatomicalCharacterShell(scene);
  const characterController = new CharacterController(characterShell);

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
  const savedAiCfg = loadJson(AI_CFG_KEY) || { provider: 'gemini', apiKey: '', apiOnlyForLearning: true };
  brainOrchestrator.setConfig(savedAiCfg);

  window.__RANCHO_DEBUG__ = {
    characterMetadata: characterShell.getMetadata(),
    farmCols: () => farmAndBuild.manager.farmCols,
    farmRows: () => farmAndBuild.manager.farmRows,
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

  const hud = createHudController({
    camera,
    controls,
    house,
    well,
    farmAndBuild,
    terrain: env.terrain,
    sound,
    characterController,
    brainOrchestrator,
    initialAiConfig: savedAiCfg,
    onQualityChange: applyQuality,
    onPersist: () => {
      saveJson(STORAGE_KEY, {
        ...farmAndBuild.manager.exportState(),
        waterLiters: well.machine.waterLiters,
      });
    },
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
  let paused = false;
  let prevWellState = well.machine.state;
  let autoThinkTimer = 0;

  const handleVisibility = () => {
    paused = document.hidden;
    if (!paused) lastTime = performance.now();
  };
  document.addEventListener('visibilitychange', handleVisibility);
  window.addEventListener('pagehide', () => { paused = true; });

  function animate(now) {
    requestAnimationFrame(animate);
    if (paused) return;

    const rawDt = (now - lastTime) / 1000;
    lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0), 0.05);
    elapsed += dt;

    controls.update();
    env.update(elapsed);
    house.update(elapsed);
    well.update(dt, elapsed);
    farmAndBuild.update(dt, elapsed);
    characterController.update(dt, elapsed);

    // Ciclo autônomo local a cada 25s (não chama API; apenas reage a sede/cansaço/exploração)
    autoThinkTimer += dt;
    if (autoThinkTimer >= 25) {
      autoThinkTimer = 0;
      if (!brainOrchestrator.isThinking && !characterController.targetPos) {
        // Força pensamento local autônomo sem gastar API no ciclo periódico
        const prevOnly = brainOrchestrator.config.apiOnlyForLearning;
        const prevKey = brainOrchestrator.config.apiKey;
        brainOrchestrator.config.apiKey = '';
        hud.triggerBrainTurn('').finally(() => {
          brainOrchestrator.config.apiKey = prevKey;
          brainOrchestrator.config.apiOnlyForLearning = prevOnly;
        });
      }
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
