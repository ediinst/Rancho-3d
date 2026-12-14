import * as THREE from 'three';
import { createWaterMaterial } from '../graphics/shaders.js';
import { WELL_STATES, WellStateMachine } from './wellLogic.js';

export { WELL_STATES, WellStateMachine };

export function createWaterWell(scene, textures, position = new THREE.Vector3(0.5, 0, 8.5), initialWater = 0) {
  const wellGroup = new THREE.Group();
  wellGroup.name = 'WaterWell';
  wellGroup.position.copy(position);

  const stoneMat = new THREE.MeshStandardMaterial({
    map: textures.stone.map,
    normalMap: textures.stone.normalMap,
    roughnessMap: textures.stone.roughnessMap,
    roughness: 0.85,
  });

  const woodMat = new THREE.MeshStandardMaterial({
    map: textures.woodDark.map,
    normalMap: textures.woodDark.normalMap,
    roughnessMap: textures.woodDark.roughnessMap,
    roughness: 0.65,
  });

  const roofMat = new THREE.MeshStandardMaterial({
    map: textures.roofTile.map,
    normalMap: textures.roofTile.normalMap,
    roughnessMap: textures.roofTile.roughnessMap,
    roughness: 0.72,
  });

  const ironMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.78, roughness: 0.35 });

  const wallProfile = [
    new THREE.Vector2(0.72, -1.6),
    new THREE.Vector2(1.02, -1.6),
    new THREE.Vector2(1.02, 0.85),
    new THREE.Vector2(1.08, 0.88),
    new THREE.Vector2(1.08, 1.0),
    new THREE.Vector2(0.72, 1.0),
    new THREE.Vector2(0.72, -1.6),
  ];
  const stoneWall = new THREE.Mesh(new THREE.LatheGeometry(wallProfile, 24), stoneMat);
  stoneWall.castShadow = true;
  stoneWall.receiveShadow = true;
  wellGroup.add(stoneWall);

  const { material: waterMat, uniforms: waterUniforms } = createWaterMaterial();
  const waterDisc = new THREE.Mesh(new THREE.CircleGeometry(0.71, 24), waterMat);
  waterDisc.rotation.x = -Math.PI / 2;
  waterDisc.position.y = -0.75;
  wellGroup.add(waterDisc);

  [-0.86, 0.86].forEach((px) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.35, 10), woodMat);
    post.position.set(px, 1.18, 0);
    post.castShadow = true;
    wellGroup.add(post);
  });

  [-0.45, 0.45].forEach((rz, idx) => {
    const slope = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.08, 1.05), roofMat);
    slope.position.set(0, 2.52, rz);
    slope.rotation.x = idx === 0 ? -0.46 : 0.46;
    slope.castShadow = true;
    wellGroup.add(slope);
  });

  const windlassGroup = new THREE.Group();
  windlassGroup.position.set(0, 1.82, 0);
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.78, 14), woodMat);
  axle.rotation.z = Math.PI / 2;
  axle.castShadow = true;
  windlassGroup.add(axle);

  const crankArm = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.34, 0.05), ironMat);
  crankArm.position.set(0.95, -0.14, 0);
  windlassGroup.add(crankArm);

  const crankHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.18, 10), woodMat);
  crankHandle.rotation.z = Math.PI / 2;
  crankHandle.position.set(1.04, -0.28, 0);
  windlassGroup.add(crankHandle);
  wellGroup.add(windlassGroup);

  const ropeMat = new THREE.MeshStandardMaterial({ color: 0xb08d57, roughness: 0.92 });
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.0, 8), ropeMat);
  wellGroup.add(rope);

  const bucketGroup = new THREE.Group();
  const bucketProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.14, 0.0),
    new THREE.Vector2(0.18, 0.32),
    new THREE.Vector2(0.16, 0.32),
    new THREE.Vector2(0.125, 0.03),
    new THREE.Vector2(0.0, 0.03),
  ];
  const bucketBody = new THREE.Mesh(new THREE.LatheGeometry(bucketProfile, 16), woodMat);
  bucketBody.castShadow = true;
  bucketGroup.add(bucketBody);

  const bucketRim = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.012, 8, 18), ironMat);
  bucketRim.rotation.x = Math.PI / 2;
  bucketRim.position.y = 0.28;
  bucketGroup.add(bucketRim);

  const bucketWater = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.13, 0.24, 14), waterMat);
  bucketWater.position.y = 0.15;
  bucketWater.visible = false;
  bucketGroup.add(bucketWater);

  wellGroup.add(bucketGroup);
  scene.add(wellGroup);

  const machine = new WellStateMachine(initialWater);

  function syncVisuals(elapsed) {
    const topY = 1.12;
    const bottomY = -0.82;
    const bucketY = THREE.MathUtils.lerp(topY, bottomY, machine.bucketProgress);
    bucketGroup.position.set(0, bucketY, 0);

    const ropeTop = 1.82;
    const ropeBottom = bucketY + 0.32;
    const ropeLen = Math.max(0.05, ropeTop - ropeBottom);
    rope.scale.set(1, ropeLen, 1);
    rope.position.set(0, ropeBottom + ropeLen / 2, 0);

    windlassGroup.rotation.x = machine.bucketProgress * Math.PI * 6;

    bucketWater.visible = machine.fillLevel > 0.05;
    if (bucketWater.visible) {
      bucketWater.scale.set(1, Math.max(0.1, machine.fillLevel), 1);
      bucketWater.position.y = 0.04 + machine.fillLevel * 0.12;
    }

    waterUniforms.uTime.value = elapsed;
    waterUniforms.uSplash.value = machine.splashIntensity;
  }

  syncVisuals(0);

  return {
    group: wellGroup,
    machine,
    trigger: () => machine.trigger(),
    consumeWater: (liters) => machine.consumeWater(liters),
    update(dt, elapsed) {
      machine.step(dt);
      syncVisuals(elapsed);
    },
  };
}
