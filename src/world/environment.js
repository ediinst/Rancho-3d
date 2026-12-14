import * as THREE from 'three';
import { createSkyDome, applyWindShader } from '../graphics/shaders.js';

export function getTerrainHeight(x, z) {
  // Área plana para o armazém, o poço e o desenvolvimento futuro do terreno
  const dx = Math.max(0, Math.abs(x) - 18);
  const dz = Math.max(0, Math.abs(z) - 16);
  const distOut = Math.hypot(dx, dz);
  if (distOut <= 0.001) return 0;

  const blend = Math.min(1, distOut / 14);
  const hills =
    Math.sin(x * 0.08) * Math.cos(z * 0.07) * 2.1 +
    Math.sin(x * 0.035 + 1.1) * 1.4;
  return hills * blend * blend;
}

export function createEnvironment(scene, textures, initialQuality = 'high') {
  const sunDir = new THREE.Vector3(0.55, 0.72, 0.42).normalize();
  const { dome, uniforms: skyUniforms } = createSkyDome(sunDir);
  scene.add(dome);

  scene.fog = new THREE.FogExp2(0xb6cde0, 0.0065);

  const hemiLight = new THREE.HemisphereLight(0xcfe8ff, 0x4b5c38, 0.78);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff4e0, 2.15);
  sunLight.position.copy(sunDir).multiplyScalar(42);
  sunLight.castShadow = true;
  sunLight.shadow.camera.left = -26;
  sunLight.shadow.camera.right = 26;
  sunLight.shadow.camera.top = 26;
  sunLight.shadow.camera.bottom = -26;
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 110;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.025;
  scene.add(sunLight);

  // Terreno com relevo orgânico nas bordas
  const terrainGeo = new THREE.PlaneGeometry(180, 180, 96, 96);
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i);
    posAttr.setY(i, getTerrainHeight(vx, vz));
  }
  terrainGeo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    map: textures.grass.map,
    normalMap: textures.grass.normalMap,
    roughnessMap: textures.grass.roughnessMap,
    roughness: 0.92,
    metalness: 0.02,
  });

  const terrain = new THREE.Mesh(terrainGeo, terrainMat);
  terrain.receiveShadow = true;
  terrain.name = 'Terrain';
  scene.add(terrain);

  // Caminhos de pedras entre o armazém, o poço e a área de cultivo futura
  const pathGroup = new THREE.Group();
  pathGroup.name = 'StonePath';
  const stoneMat = new THREE.MeshStandardMaterial({
    map: textures.stone.map,
    normalMap: textures.stone.normalMap,
    roughnessMap: textures.stone.roughnessMap,
    roughness: 0.85,
  });
  const pathCoords = [
    [5.5, 1.6], [4.8, 2.5], [4.0, 3.4], [3.1, 4.3],
    [2.2, 5.2], [1.3, 5.9], [0.5, 6.5],
    [4.6, 0.4], [3.8, -0.6], [3.1, -1.8], [2.6, -3.0], [2.5, -4.0],
  ];
  pathCoords.forEach(([px, pz], idx) => {
    const slab = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, 0.06, 7), stoneMat);
    slab.position.set(px, 0.02, pz);
    slab.rotation.y = idx * 0.7;
    slab.scale.set(1.15, 1, 0.85);
    slab.receiveShadow = true;
    pathGroup.add(slab);
  });
  scene.add(pathGroup);

  // Grama instanciada com shader de vento
  const MAX_GRASS = 16000;
  const bladeGeo = new THREE.ConeGeometry(0.045, 0.34, 3);
  bladeGeo.translate(0, 0.17, 0);

  const grassMat = new THREE.MeshStandardMaterial({
    color: 0x4b8b3b,
    roughness: 0.85,
    metalness: 0.0,
  });
  const windUniforms = applyWindShader(grassMat, { amplitude: 0.07, speed: 2.0, isInstanced: true });

  const grassMesh = new THREE.InstancedMesh(bladeGeo, grassMat, MAX_GRASS);
  grassMesh.receiveShadow = true;
  grassMesh.name = 'InstancedGrass';

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  let placed = 0;
  let attempts = 0;
  while (placed < MAX_GRASS && attempts < MAX_GRASS * 3) {
    attempts++;
    const gx = (Math.random() - 0.5) * 64;
    const gz = (Math.random() - 0.5) * 64;
    // Preservar área física do armazém e a borda do poço; o restante começa como terreno natural.
    if (gx > 5.5 && gx < 10.5 && gz > -2.0 && gz < 2.0) continue;
    if (Math.hypot(gx - 0.5, gz - 8.5) < 1.8) continue;

    const gy = getTerrainHeight(gx, gz);
    dummy.position.set(gx, gy, gz);
    dummy.rotation.set(
      (Math.random() - 0.5) * 0.22,
      Math.random() * Math.PI * 2,
      (Math.random() - 0.5) * 0.22
    );
    const s = 0.75 + Math.random() * 0.85;
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    grassMesh.setMatrixAt(placed, dummy.matrix);

    color.setHSL(0.27 + (Math.random() - 0.5) * 0.04, 0.45, 0.28 + Math.random() * 0.12);
    grassMesh.setColorAt(placed, color);
    placed++;
  }
  grassMesh.instanceMatrix.needsUpdate = true;
  if (grassMesh.instanceColor) grassMesh.instanceColor.needsUpdate = true;
  scene.add(grassMesh);

  // Árvores e rochas ao redor do terreno para compor o ambiente natural
  const envProps = new THREE.Group();
  envProps.name = 'EnvironmentProps';
  const barkMat = new THREE.MeshStandardMaterial({
    map: textures.bark.map,
    normalMap: textures.bark.normalMap,
    roughnessMap: textures.bark.roughnessMap,
    roughness: 0.9,
  });
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x386e2c,
    roughness: 0.82,
  });
  const leafWind = applyWindShader(leafMat, { amplitude: 0.04, speed: 1.4, isInstanced: false });

  const treeSpots = [
    [-20, -14], [-22, 4], [-17, 15], [14, -14], [18, 12], [22, -3], [-4, -17], [10, 17],
  ];
  treeSpots.forEach(([tx, tz], i) => {
    const ty = getTerrainHeight(tx, tz);
    const tree = buildNaturalTree(barkMat, leafMat, 0.9 + (i % 3) * 0.25);
    tree.position.set(tx, ty, tz);
    envProps.add(tree);
  });

  const rockSpots = [
    [-16, -9], [12, -10], [13, 8], [-15, 11], [4, 13],
  ];
  rockSpots.forEach(([rx, rz], i) => {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65 + (i % 2) * 0.3, 1), stoneMat);
    rock.position.set(rx, getTerrainHeight(rx, rz) + 0.25, rz);
    rock.scale.set(1.2, 0.72, 1.0);
    rock.rotation.set(i * 0.4, i * 1.1, 0);
    rock.castShadow = true;
    rock.receiveShadow = true;
    envProps.add(rock);
  });

  scene.add(envProps);

  function setQuality(preset, shadowsEnabled) {
    const counts = { low: 1500, medium: 5000, high: 10000, ultra: placed };
    const shadowSizes = { low: 512, medium: 1024, high: 2048, ultra: 2048 };
    grassMesh.count = Math.min(placed, counts[preset] ?? 10000);
    sunLight.castShadow = Boolean(shadowsEnabled);
    const mapSize = shadowSizes[preset] ?? 2048;
    if (sunLight.shadow.mapSize.width !== mapSize) {
      sunLight.shadow.mapSize.set(mapSize, mapSize);
      if (sunLight.shadow.map) {
        sunLight.shadow.map.dispose();
        sunLight.shadow.map = null;
      }
    }
  }

  setQuality(initialQuality, true);

  return {
    sunLight,
    terrain,
    setQuality,
    update(elapsed) {
      skyUniforms.uTime.value = elapsed;
      windUniforms.uWindTime.value = elapsed;
      leafWind.uWindTime.value = elapsed;
    },
  };
}

export function buildNaturalTree(barkMat, leafMat, scale = 1) {
  const tree = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * scale, 0.28 * scale, 2.4 * scale, 10), barkMat);
  trunk.position.y = 1.2 * scale;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  tree.add(trunk);

  const canopyOffsets = [
    [0, 2.7, 0, 1.15],
    [-0.55, 2.35, 0.35, 0.85],
    [0.55, 2.4, -0.3, 0.88],
    [0.1, 3.25, 0.15, 0.78],
  ];
  canopyOffsets.forEach(([cx, cy, cz, cr]) => {
    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(cr * scale, 1), leafMat);
    crown.position.set(cx * scale, cy * scale, cz * scale);
    crown.castShadow = true;
    crown.receiveShadow = true;
    tree.add(crown);
  });

  return tree;
}
