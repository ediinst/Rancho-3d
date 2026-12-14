import * as THREE from 'three';

function createLatheLimb(radiiProfile, segments = 16, material) {
  const pts = radiiProfile.map(([r, y]) => new THREE.Vector2(r, y));
  const mesh = new THREE.Mesh(new THREE.LatheGeometry(pts, segments), material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function buildHand(skinMat, side = 1) {
  const hand = new THREE.Group();
  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.09, 0.028), skinMat);
  palm.position.y = -0.045;
  palm.castShadow = true;
  hand.add(palm);

  // Polegar
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.032, 4, 8), skinMat);
  thumb.position.set(side * 0.042, -0.032, 0.015);
  thumb.rotation.z = side * -0.55;
  hand.add(thumb);

  // 4 dedos articuláveis
  for (let i = 0; i < 4; i++) {
    const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.0085, 0.046, 4, 8), skinMat);
    finger.position.set((i - 1.5) * 0.018, -0.112, 0);
    finger.castShadow = true;
    hand.add(finger);
  }
  return hand;
}

function buildFoot(bootMat) {
  const foot = new THREE.Group();
  const heel = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.075, 0.14), bootMat);
  heel.position.set(0, -0.04, 0.02);
  heel.castShadow = true;
  foot.add(heel);

  const toeBox = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), bootMat);
  toeBox.scale.set(0.92, 0.65, 1.35);
  toeBox.position.set(0, -0.048, 0.11);
  toeBox.castShadow = true;
  foot.add(toeBox);
  return foot;
}

export function createAnatomicalCharacterShell(scene, position = new THREE.Vector3(-0.5, 0, 6.2)) {
  const root = new THREE.Group();
  root.name = 'AnatomicalCharacterShell';
  root.position.copy(position);
  root.rotation.y = 0.45;

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xdba98a,
    roughness: 0.62,
    metalness: 0.02,
  });

  const shirtMat = new THREE.MeshStandardMaterial({
    color: 0x3b6978,
    roughness: 0.85,
  });

  const pantsMat = new THREE.MeshStandardMaterial({
    color: 0x2f3b4c,
    roughness: 0.88,
  });

  const bootMat = new THREE.MeshStandardMaterial({
    color: 0x4b3222,
    roughness: 0.72,
  });

  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x251a14,
    roughness: 0.85,
  });

  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.2 });

  // Pelve (centro anatômico em y = 0.94)
  const pelvis = new THREE.Group();
  pelvis.position.y = 0.94;
  root.add(pelvis);

  const pelvisMesh = createLatheLimb([
    [0.0, -0.06],
    [0.14, -0.03],
    [0.165, 0.05],
    [0.15, 0.12],
    [0.0, 0.12],
  ], 18, pantsMat);
  pelvisMesh.scale.set(1.05, 1, 0.78);
  pelvis.add(pelvisMesh);

  // Coluna e Tórax
  const spine = new THREE.Group();
  spine.position.y = 0.1;
  pelvis.add(spine);

  const abdomen = createLatheLimb([
    [0.135, 0.0],
    [0.145, 0.12],
    [0.175, 0.28],
    [0.185, 0.42],
    [0.14, 0.48],
    [0.0, 0.49],
  ], 20, shirtMat);
  abdomen.scale.set(1.12, 1, 0.76);
  spine.add(abdomen);

  // Pescoço e Cabeça anatômica
  const neck = new THREE.Group();
  neck.position.y = 0.48;
  spine.add(neck);

  const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.062, 0.12, 14), skinMat);
  neckMesh.position.y = 0.05;
  neckMesh.castShadow = true;
  neck.add(neckMesh);

  const head = new THREE.Group();
  head.position.y = 0.14;
  neck.add(head);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.112, 20, 18), skinMat);
  cranium.scale.set(0.88, 1.08, 0.96);
  cranium.position.y = 0.08;
  cranium.castShadow = true;
  head.add(cranium);

  const jaw = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.052, 0.08, 14), skinMat);
  jaw.position.set(0, 0.01, 0.015);
  jaw.scale.set(0.92, 1, 0.95);
  head.add(jaw);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.045, 8), skinMat);
  nose.rotation.x = Math.PI / 2.2;
  nose.position.set(0, 0.068, 0.106);
  head.add(nose);

  [-0.036, 0.036].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.013, 10, 10), eyeMat);
    eye.position.set(ex, 0.09, 0.095);
    head.add(eye);
  });

  [-0.098, 0.098].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), skinMat);
    ear.scale.set(0.45, 1.15, 0.7);
    ear.position.set(ex, 0.075, -0.005);
    head.add(ear);
  });

  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.117, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
  hair.scale.set(0.9, 1.08, 1.0);
  hair.position.set(0, 0.088, -0.01);
  hair.rotation.x = -0.25;
  head.add(hair);

  // Braços (Esquerdo e Direito)
  function buildArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.225, 0.42, 0);
    spine.add(shoulder);

    const deltoid = new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 12), shirtMat);
    deltoid.castShadow = true;
    shoulder.add(deltoid);

    const upperArm = createLatheLimb([
      [0.056, 0.0],
      [0.054, -0.14],
      [0.045, -0.28],
    ], 14, skinMat);
    shoulder.add(upperArm);

    const sleeve = createLatheLimb([
      [0.063, 0.02],
      [0.061, -0.13],
    ], 14, shirtMat);
    shoulder.add(sleeve);

    const elbow = new THREE.Group();
    elbow.position.y = -0.28;
    shoulder.add(elbow);

    const forearm = createLatheLimb([
      [0.046, 0.0],
      [0.042, -0.11],
      [0.031, -0.25],
    ], 14, skinMat);
    elbow.add(forearm);

    const wrist = new THREE.Group();
    wrist.position.y = -0.25;
    elbow.add(wrist);

    const hand = buildHand(skinMat, side);
    wrist.add(hand);

    return { shoulder, elbow, wrist, hand };
  }

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // Pernas (Esquerda e Direita)
  function buildLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.1, -0.02, 0);
    pelvis.add(hip);

    const thigh = createLatheLimb([
      [0.088, 0.0],
      [0.082, -0.18],
      [0.064, -0.43],
    ], 16, pantsMat);
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.43;
    hip.add(knee);

    const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 10), pantsMat);
    knee.add(kneeCap);

    const shin = createLatheLimb([
      [0.062, 0.0],
      [0.066, -0.14], // panturrilha
      [0.046, -0.41],
    ], 16, pantsMat);
    knee.add(shin);

    const ankle = new THREE.Group();
    ankle.position.y = -0.41;
    knee.add(ankle);

    const foot = buildFoot(bootMat);
    ankle.add(foot);

    return { hip, knee, ankle, foot };
  }

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  scene.add(root);

  return {
    root,
    mode: 'shell-only',
    getJoints: () => ({
      pelvis,
      spine,
      neck,
      head,
      leftArm,
      rightArm,
      leftLeg,
      rightLeg,
    }),
    getMetadata: () => ({
      programmed: false,
      heightMeters: 1.76,
      readyForRigging: true,
    }),
  };
}
