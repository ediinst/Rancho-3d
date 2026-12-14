import * as THREE from 'three';
import { buildNaturalTree } from './environment.js';
import { applyWindShader } from '../graphics/shaders.js';
import { BLOCK_MATERIALS, WorldGridManager } from './gridLogic.js';

export { BLOCK_MATERIALS, WorldGridManager };

export function createFarmingAndBuildingSystem(scene, textures) {
  const manager = new WorldGridManager();

  const farmGroup = new THREE.Group();
  farmGroup.name = 'FarmingArea';
  scene.add(farmGroup);

  const blocksGroup = new THREE.Group();
  blocksGroup.name = 'BuildingBlocks';
  scene.add(blocksGroup);

  const soilDryMat = new THREE.MeshStandardMaterial({
    map: textures.soilDry.map,
    normalMap: textures.soilDry.normalMap,
    roughnessMap: textures.soilDry.roughnessMap,
    roughness: 0.92,
  });

  const soilWetMat = new THREE.MeshStandardMaterial({
    map: textures.soilWet.map,
    normalMap: textures.soilWet.normalMap,
    roughnessMap: textures.soilWet.roughnessMap,
    roughness: 0.42,
  });

  const borderMat = new THREE.MeshStandardMaterial({
    map: textures.woodDark.map,
    normalMap: textures.woodDark.normalMap,
    roughness: 0.72,
  });

  const barkMat = new THREE.MeshStandardMaterial({
    map: textures.bark.map,
    normalMap: textures.bark.normalMap,
    roughness: 0.9,
  });

  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3d7d2e, roughness: 0.8 });
  const cropWind = applyWindShader(leafMat, { amplitude: 0.03, speed: 1.7, isInstanced: false });

  const blockMaterials = {
    wood: new THREE.MeshStandardMaterial({
      map: textures.woodFloor.map,
      normalMap: textures.woodFloor.normalMap,
      roughnessMap: textures.woodFloor.roughnessMap,
      roughness: 0.6,
    }),
    stone: new THREE.MeshStandardMaterial({
      map: textures.stone.map,
      normalMap: textures.stone.normalMap,
      roughnessMap: textures.stone.roughnessMap,
      roughness: 0.82,
    }),
    brick: new THREE.MeshStandardMaterial({
      map: textures.brick.map,
      normalMap: textures.brick.normalMap,
      roughnessMap: textures.brick.roughnessMap,
      roughness: 0.78,
    }),
    dirt: new THREE.MeshStandardMaterial({
      map: textures.soilDry.map,
      normalMap: textures.soilDry.normalMap,
      roughness: 0.92,
    }),
    glass: new THREE.MeshPhysicalMaterial({
      color: 0xdbeafe,
      transparent: true,
      opacity: 0.42,
      roughness: 0.08,
      metalness: 0.05,
    }),
  };

  const plotMeshes = new Map();
  const blockMeshes = new Map();
  const plotGeo = new THREE.BoxGeometry(0.92, 0.08, 0.92);
  const blockGeo = new THREE.BoxGeometry(1, 1, 1);

  const fenceGroup = new THREE.Group();
  farmGroup.add(fenceGroup);

  function rebuildFence() {
    fenceGroup.clear();
    const minX = manager.farmOriginX;
    const maxX = manager.farmOriginX + manager.farmCols;
    const minZ = manager.farmOriginZ;
    const maxZ = manager.farmOriginZ + manager.farmRows;
    const cx = (minX + maxX) / 2;
    const cz = (minZ + maxZ) / 2;
    const w = maxX - minX;
    const d = maxZ - minZ;

    const topRail = new THREE.Mesh(new THREE.BoxGeometry(w + 0.24, 0.12, 0.12), borderMat);
    topRail.position.set(cx, 0.06, minZ - 0.06);
    fenceGroup.add(topRail);

    const botRail = new THREE.Mesh(new THREE.BoxGeometry(w + 0.24, 0.12, 0.12), borderMat);
    botRail.position.set(cx, 0.06, maxZ + 0.06);
    fenceGroup.add(botRail);

    const leftRail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, d + 0.24), borderMat);
    leftRail.position.set(minX - 0.06, 0.06, cz);
    fenceGroup.add(leftRail);

    const rightRail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, d + 0.24), borderMat);
    rightRail.position.set(maxX + 0.06, 0.06, cz);
    fenceGroup.add(rightRail);
  }

  function buildCropPlant() {
    const g = new THREE.Group();
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, 0.65, 7), leafMat);
    stalk.position.y = 0.32;
    stalk.castShadow = true;
    g.add(stalk);

    for (let i = 0; i < 4; i++) {
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.02, 0.08), leafMat);
      leaf.position.set(0, 0.22 + i * 0.12, 0);
      leaf.rotation.y = i * (Math.PI / 2);
      leaf.rotation.z = 0.35;
      g.add(leaf);
    }
    return g;
  }

  function syncPlotsVisuals() {
    rebuildFence();
    for (const [key, plot] of manager.plots.entries()) {
      let entry = plotMeshes.get(key);
      if (!entry) {
        const mesh = new THREE.Mesh(plotGeo, soilDryMat);
        mesh.position.set(plot.gx + 0.5, 0.04, plot.gz + 0.5);
        mesh.receiveShadow = true;
        mesh.userData = { plotGx: plot.gx, plotGz: plot.gz };
        farmGroup.add(mesh);
        entry = { mesh, plantObj: null, plantType: null };
        plotMeshes.set(key, entry);
      }

      entry.mesh.material = plot.watered ? soilWetMat : soilDryMat;

      if (plot.plantType && entry.plantType !== plot.plantType) {
        if (entry.plantObj) entry.mesh.remove(entry.plantObj);
        entry.plantObj = plot.plantType === 'tree'
          ? buildNaturalTree(barkMat, leafMat, 0.65)
          : buildCropPlant();
        entry.plantObj.position.set(0, 0.04, 0);
        entry.mesh.add(entry.plantObj);
        entry.plantType = plot.plantType;
      } else if (!plot.plantType && entry.plantObj) {
        entry.mesh.remove(entry.plantObj);
        entry.plantObj = null;
        entry.plantType = null;
      }

      if (entry.plantObj) {
        const s = 0.25 + plot.growth * 0.75;
        entry.plantObj.scale.set(s, s, s);
      }
    }
  }

  function syncBlocksVisuals() {
    for (const [key, mesh] of blockMeshes.entries()) {
      if (!manager.blocks.has(key)) {
        blocksGroup.remove(mesh);
        blockMeshes.delete(key);
      }
    }
    for (const [key, block] of manager.blocks.entries()) {
      if (!blockMeshes.has(key)) {
        const mat = blockMaterials[block.materialId] || blockMaterials.wood;
        const mesh = new THREE.Mesh(blockGeo, mat);
        mesh.position.set(block.gx + 0.5, block.gy + 0.5, block.gz + 0.5);
        mesh.castShadow = block.materialId !== 'glass';
        mesh.receiveShadow = true;
        mesh.userData = { blockGx: block.gx, blockGy: block.gy, blockGz: block.gz };
        blocksGroup.add(mesh);
        blockMeshes.set(key, mesh);
      }
    }
  }

  syncPlotsVisuals();
  syncBlocksVisuals();

  return {
    manager,
    farmGroup,
    blocksGroup,
    getInteractablePlots: () => Array.from(plotMeshes.values()).map((e) => e.mesh),
    getInteractableBlocks: () => Array.from(blockMeshes.values()),
    syncPlotsVisuals,
    syncBlocksVisuals,
    expandFarm(dir) {
      const info = manager.expandFarm(dir);
      syncPlotsVisuals();
      return info;
    },
    update(dt, elapsed) {
      cropWind.uWindTime.value = elapsed;
      if (manager.stepGrowth(dt)) {
        for (const [key, plot] of manager.plots.entries()) {
          const entry = plotMeshes.get(key);
          if (entry && entry.plantObj) {
            const s = 0.25 + plot.growth * 0.75;
            entry.plantObj.scale.set(s, s, s);
          }
        }
      }
    },
  };
}
