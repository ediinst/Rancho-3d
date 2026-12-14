import * as THREE from 'three';
import { createTvScreenMaterial } from '../graphics/shaders.js';

function createBox(w, h, d, mat, { cast = true, receive = true } = {}) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  return mesh;
}

function addWallSegment(group, x1, z1, x2, z2, height, thickness, mat) {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const len = Math.hypot(dx, dz);
  if (len < 0.01) return;
  const wall = createBox(len, height, thickness, mat);
  wall.position.set((x1 + x2) / 2, height / 2, (z1 + z2) / 2);
  wall.rotation.y = -Math.atan2(dz, dx);
  group.add(wall);
  return wall;
}

function buildToilet(ceramicMat, chromeMat) {
  const toilet = new THREE.Group();
  // Base + bojo com LatheGeometry
  const points = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.16, 0.0),
    new THREE.Vector2(0.13, 0.14),
    new THREE.Vector2(0.19, 0.34),
    new THREE.Vector2(0.21, 0.40),
    new THREE.Vector2(0.16, 0.40),
    new THREE.Vector2(0.13, 0.25),
    new THREE.Vector2(0.0, 0.22),
  ];
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(points, 18), ceramicMat);
  bowl.castShadow = true;
  bowl.receiveShadow = true;
  toilet.add(bowl);

  // Assento
  const seat = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.028, 10, 20), ceramicMat);
  seat.rotation.x = Math.PI / 2;
  seat.position.set(0, 0.41, 0.02);
  seat.scale.set(0.95, 1.12, 1);
  toilet.add(seat);

  // Caixa acoplada
  const tank = createBox(0.38, 0.36, 0.18, ceramicMat);
  tank.position.set(0, 0.56, -0.17);
  toilet.add(tank);

  // Botão de descarga
  const flushBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.02, 12), chromeMat);
  flushBtn.position.set(0, 0.75, -0.17);
  toilet.add(flushBtn);

  return toilet;
}

function buildShower(tileMat, chromeMat, glassMat) {
  const shower = new THREE.Group();
  // Base com ralo
  const tray = createBox(1.0, 0.06, 1.0, tileMat, { cast: false, receive: true });
  tray.position.y = 0.03;
  shower.add(tray);

  const drain = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.01, 14), chromeMat);
  drain.position.set(0, 0.062, 0);
  shower.add(drain);

  // Box de vidro (2 painéis)
  const glass1 = createBox(0.02, 2.0, 1.0, glassMat, { cast: false, receive: false });
  glass1.position.set(0.49, 1.03, 0);
  shower.add(glass1);

  const glass2 = createBox(0.55, 2.0, 0.02, glassMat, { cast: false, receive: false });
  glass2.position.set(0.22, 1.03, 0.49);
  shower.add(glass2);

  // Registro e ducha
  const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.05, 12), chromeMat);
  valve.rotation.z = Math.PI / 2;
  valve.position.set(-0.46, 1.1, 0);
  shower.add(valve);

  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.32, 10), chromeMat);
  pipe.rotation.z = Math.PI / 2;
  pipe.position.set(-0.32, 2.05, 0);
  shower.add(pipe);

  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.05, 0.05, 16), chromeMat);
  head.position.set(-0.18, 2.0, 0);
  shower.add(head);

  return shower;
}

function buildBathroomSink(ceramicMat, woodMat, chromeMat) {
  const sink = new THREE.Group();
  const cabinet = createBox(0.65, 0.72, 0.45, woodMat);
  cabinet.position.y = 0.36;
  sink.add(cabinet);

  const basin = createBox(0.68, 0.08, 0.48, ceramicMat);
  basin.position.y = 0.75;
  sink.add(basin);

  const faucet = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.16, 10), chromeMat);
  faucet.position.set(0, 0.86, -0.15);
  sink.add(faucet);

  const mirror = createBox(0.56, 0.72, 0.03, new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    metalness: 0.9,
    roughness: 0.08,
  }));
  mirror.position.set(0, 1.38, -0.21);
  sink.add(mirror);
  return sink;
}

function buildSofa(fabricMat, woodMat, cushionMat) {
  const sofa = new THREE.Group();
  // Base de madeira
  const base = createBox(2.2, 0.14, 0.9, woodMat);
  base.position.y = 0.14;
  sofa.add(base);

  // Pés
  [[-0.98, -0.36], [0.98, -0.36], [-0.98, 0.36], [0.98, 0.36]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.02, 0.1, 8), woodMat);
    leg.position.set(lx, 0.05, lz);
    sofa.add(leg);
  });

  // 3 assentos arredondados
  for (let i = -1; i <= 1; i++) {
    const seat = createBox(0.64, 0.18, 0.78, fabricMat);
    seat.position.set(i * 0.67, 0.29, 0.03);
    sofa.add(seat);

    const back = createBox(0.64, 0.48, 0.18, fabricMat);
    back.position.set(i * 0.67, 0.56, -0.33);
    back.rotation.x = -0.12;
    sofa.add(back);
  }

  // Braços laterais
  [-1.03, 1.03].forEach((ax) => {
    const arm = createBox(0.16, 0.42, 0.9, fabricMat);
    arm.position.set(ax, 0.38, 0);
    sofa.add(arm);
  });

  // Almofadas decorativas
  [-0.78, 0.78].forEach((px, idx) => {
    const pillow = createBox(0.32, 0.28, 0.12, cushionMat);
    pillow.position.set(px, 0.5, -0.16);
    pillow.rotation.set(-0.2, idx === 0 ? 0.35 : -0.35, 0);
    sofa.add(pillow);
  });

  return sofa;
}

function buildBed(woodMat, mattressMat, blanketMat, pillowMat, isDouble = true) {
  const bed = new THREE.Group();
  const w = isDouble ? 1.55 : 1.0;
  const frame = createBox(w, 0.2, 2.05, woodMat);
  frame.position.y = 0.2;
  bed.add(frame);

  const headboard = createBox(w + 0.06, 0.95, 0.1, woodMat);
  headboard.position.set(0, 0.55, -1.0);
  bed.add(headboard);

  const mattress = createBox(w - 0.08, 0.2, 1.92, mattressMat);
  mattress.position.set(0, 0.38, 0.02);
  bed.add(mattress);

  const blanket = createBox(w - 0.04, 0.06, 1.25, blanketMat);
  blanket.position.set(0, 0.49, 0.34);
  bed.add(blanket);

  const pOffsets = isDouble ? [-0.36, 0.36] : [0];
  pOffsets.forEach((px) => {
    const pillow = createBox(0.46, 0.11, 0.32, pillowMat);
    pillow.position.set(px, 0.52, -0.72);
    pillow.rotation.x = 0.18;
    bed.add(pillow);
  });

  return bed;
}

export function createHouse(scene, textures) {
  const houseGroup = new THREE.Group();
  houseGroup.name = 'House';

  const wallMat = new THREE.MeshStandardMaterial({
    map: textures.plaster.map,
    normalMap: textures.plaster.normalMap,
    roughnessMap: textures.plaster.roughnessMap,
    roughness: 0.85,
  });

  const woodFloorMat = new THREE.MeshStandardMaterial({
    map: textures.woodFloor.map,
    normalMap: textures.woodFloor.normalMap,
    roughnessMap: textures.woodFloor.roughnessMap,
    roughness: 0.55,
  });

  const woodDarkMat = new THREE.MeshStandardMaterial({
    map: textures.woodDark.map,
    normalMap: textures.woodDark.normalMap,
    roughnessMap: textures.woodDark.roughnessMap,
    roughness: 0.55,
  });

  const tileBathMat = new THREE.MeshStandardMaterial({
    map: textures.tileBathroom.map,
    normalMap: textures.tileBathroom.normalMap,
    roughnessMap: textures.tileBathroom.roughnessMap,
    roughness: 0.25,
  });

  const tileKitchenMat = new THREE.MeshStandardMaterial({
    map: textures.tileKitchen.map,
    normalMap: textures.tileKitchen.normalMap,
    roughnessMap: textures.tileKitchen.roughnessMap,
    roughness: 0.3,
  });

  const fabricMat = new THREE.MeshStandardMaterial({
    map: textures.fabricSofa.map,
    normalMap: textures.fabricSofa.normalMap,
    roughnessMap: textures.fabricSofa.roughnessMap,
    roughness: 0.88,
  });

  const stoneMat = new THREE.MeshStandardMaterial({
    map: textures.stone.map,
    normalMap: textures.stone.normalMap,
    roughnessMap: textures.stone.roughnessMap,
    roughness: 0.8,
  });

  const ceramicMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.16, metalness: 0.05 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.15, metalness: 0.92 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.7 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xdbeafe,
    transparent: true,
    opacity: 0.32,
    roughness: 0.08,
    metalness: 0.05,
  });

  // Alicerce de pedra
  const foundation = createBox(12.4, 0.18, 10.4, stoneMat, { cast: false, receive: true });
  foundation.position.set(-7, 0.09, 0);
  houseGroup.add(foundation);

  // Pisos por cômodo (y = 0.18)
  const addFloor = (x1, z1, x2, z2, mat) => {
    const f = createBox(x2 - x1, 0.03, z2 - z1, mat, { cast: false, receive: true });
    f.position.set((x1 + x2) / 2, 0.19, (z1 + z2) / 2);
    houseGroup.add(f);
  };
  addFloor(-13, 0, -6.5, 5, woodFloorMat);      // Sala
  addFloor(-6.5, 0, -1, 5, tileKitchenMat);     // Cozinha
  addFloor(-13, -2.5, -7.5, 0, woodFloorMat);   // Quarto 1 (parte L)
  addFloor(-10.2, -5, -7.5, -2.5, woodFloorMat);// Quarto 1 (cama)
  addFloor(-13, -5, -10.2, -2.5, tileBathMat);  // Banheiro Suíte
  addFloor(-7.5, -5, -5.0, -2.2, tileBathMat);  // Banheiro Social
  addFloor(-7.5, -2.2, -5.0, 0, woodFloorMat);  // Hall
  addFloor(-5.0, -5, -1.0, 0, woodFloorMat);    // Quarto 2

  const H = 2.9;
  const T = 0.16;

  // Paredes externas (com vãos de porta frontal e janelas)
  addWallSegment(houseGroup, -13, -5, -1, -5, H, T, wallMat);        // Fundo (-Z)
  addWallSegment(houseGroup, -13, -5, -13, 5, H, T, wallMat);        // Esquerda (-X)
  addWallSegment(houseGroup, -1, -5, -1, 5, H, T, wallMat);          // Direita (+X)
  // Frente (+Z = 5) com porta de entrada entre x=-10.1 e x=-8.9
  addWallSegment(houseGroup, -13, 5, -10.1, 5, H, T, wallMat);
  addWallSegment(houseGroup, -8.9, 5, -1, 5, H, T, wallMat);
  const doorHeader = createBox(1.2, 0.7, T, wallMat);
  doorHeader.position.set(-9.5, 2.55, 5);
  houseGroup.add(doorHeader);

  // Porta frontal
  const frontDoor = createBox(1.14, 2.15, 0.06, woodDarkMat);
  frontDoor.position.set(-9.5, 1.27, 5);
  houseGroup.add(frontDoor);

  // Paredes internas divisórias (com vãos de passagem)
  // Divisão Sala / Cozinha (x=-6.5, vão z=1.8..3.2)
  addWallSegment(houseGroup, -6.5, 0, -6.5, 1.8, H, T, wallMat);
  addWallSegment(houseGroup, -6.5, 3.2, -6.5, 5, H, T, wallMat);

  // Divisão Frente / Fundos (z=0, vãos em x=-8.8..-7.8 para Quarto 1 e x=-6.7..-5.5 para Hall)
  addWallSegment(houseGroup, -13, 0, -8.8, 0, H, T, wallMat);
  addWallSegment(houseGroup, -7.8, 0, -6.7, 0, H, T, wallMat);
  addWallSegment(houseGroup, -5.5, 0, -1, 0, H, T, wallMat);

  // Banheiro da Suíte (x=-10.2, z=-5..-2.5 com vão z=-3.9..-3.1; z=-2.5, x=-13..-10.2)
  addWallSegment(houseGroup, -13, -2.5, -10.2, -2.5, H, T, wallMat);
  addWallSegment(houseGroup, -10.2, -5, -10.2, -3.9, H, T, wallMat);
  addWallSegment(houseGroup, -10.2, -3.1, -10.2, -2.5, H, T, wallMat);

  // Divisão Quarto 1 / Banheiro Social + Hall (x=-7.5, z=-5..0)
  addWallSegment(houseGroup, -7.5, -5, -7.5, 0, H, T, wallMat);

  // Banheiro Social (z=-2.2, x=-7.5..-5.0 com vão x=-6.6..-5.7)
  addWallSegment(houseGroup, -7.5, -2.2, -6.6, -2.2, H, T, wallMat);
  addWallSegment(houseGroup, -5.7, -2.2, -5.0, -2.2, H, T, wallMat);

  // Divisão Hall / Quarto 2 (x=-5.0, z=-5..0 com vão z=-1.8..-0.9)
  addWallSegment(houseGroup, -5.0, -5, -5.0, -1.8, H, T, wallMat);
  addWallSegment(houseGroup, -5.0, -0.9, -5.0, 0, H, T, wallMat);

  // --- MOBÍLIA DA SALA ---
  const cushionMat = new THREE.MeshStandardMaterial({ color: 0xc27848, roughness: 0.85 });
  const sofa = buildSofa(fabricMat, woodDarkMat, cushionMat);
  sofa.position.set(-11.7, 0.2, 2.5);
  sofa.rotation.y = Math.PI / 2;
  houseGroup.add(sofa);

  const rug = createBox(2.4, 0.015, 2.8, new THREE.MeshStandardMaterial({ color: 0x9c8c78, roughness: 0.95 }), { cast: false });
  rug.position.set(-9.7, 0.21, 2.5);
  houseGroup.add(rug);

  const coffeeTable = createBox(0.75, 0.36, 1.2, woodDarkMat);
  coffeeTable.position.set(-9.8, 0.38, 2.5);
  houseGroup.add(coffeeTable);

  // Rack e TV
  const tvRack = createBox(0.45, 0.52, 1.9, woodDarkMat);
  tvRack.position.set(-7.15, 0.46, 2.5);
  houseGroup.add(tvRack);

  const tvFrame = createBox(0.06, 0.82, 1.45, darkMetalMat);
  tvFrame.position.set(-7.05, 1.25, 2.5);
  houseGroup.add(tvFrame);

  const { material: tvScreenMat, uniforms: tvUniforms } = createTvScreenMaterial();
  const tvScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 0.74), tvScreenMat);
  tvScreen.position.set(-7.09, 1.25, 2.5);
  tvScreen.rotation.y = -Math.PI / 2;
  houseGroup.add(tvScreen);

  // --- MOBÍLIA DA COZINHA ---
  // Bancada + pia + torneira
  const counterBase = createBox(0.72, 0.86, 2.4, woodDarkMat);
  counterBase.position.set(-1.46, 0.63, 3.4);
  houseGroup.add(counterBase);

  const counterTop = createBox(0.76, 0.06, 2.44, stoneMat);
  counterTop.position.set(-1.46, 1.08, 3.4);
  houseGroup.add(counterTop);

  const sinkBasin = createBox(0.48, 0.03, 0.62, chromeMat);
  sinkBasin.position.set(-1.44, 1.11, 3.4);
  houseGroup.add(sinkBasin);

  const kitchenFaucet = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.25, 10), chromeMat);
  kitchenFaucet.position.set(-1.24, 1.23, 3.4);
  houseGroup.add(kitchenFaucet);

  // Fogão 4 bocas
  const stove = createBox(0.68, 0.88, 0.74, chromeMat);
  stove.position.set(-1.46, 0.64, 1.72);
  houseGroup.add(stove);

  const ovenGlass = createBox(0.02, 0.36, 0.56, darkMetalMat);
  ovenGlass.position.set(-1.81, 0.58, 1.72);
  houseGroup.add(ovenGlass);

  [[-1.32, 1.54], [-1.58, 1.54], [-1.32, 1.9], [-1.58, 1.9]].forEach(([bx, bz]) => {
    const burner = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.02, 14), darkMetalMat);
    burner.position.set(bx, 1.09, bz);
    houseGroup.add(burner);
  });

  // Geladeira
  const fridge = createBox(0.76, 1.88, 0.78, new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.65, roughness: 0.28 }));
  fridge.position.set(-1.5, 1.14, 0.65);
  houseGroup.add(fridge);

  // Mesa de jantar + 2 cadeiras
  const diningTable = createBox(1.2, 0.06, 0.85, woodDarkMat);
  diningTable.position.set(-4.3, 0.96, 2.7);
  houseGroup.add(diningTable);
  const tableLeg = createBox(0.14, 0.75, 0.14, darkMetalMat);
  tableLeg.position.set(-4.3, 0.58, 2.7);
  houseGroup.add(tableLeg);

  [-3.55, -5.05].forEach((cx) => {
    const chairSeat = createBox(0.42, 0.05, 0.42, woodDarkMat);
    chairSeat.position.set(cx, 0.64, 2.7);
    houseGroup.add(chairSeat);
    const chairBack = createBox(0.05, 0.45, 0.42, woodDarkMat);
    chairBack.position.set(cx + (cx > -4.3 ? 0.18 : -0.18), 0.88, 2.7);
    houseGroup.add(chairBack);
  });

  // --- QUARTO 1 (SUÍTE) ---
  const mattressMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.85 });
  const blanket1Mat = new THREE.MeshStandardMaterial({ color: 0x3b5978, roughness: 0.88 });
  const pillowMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 });

  const bed1 = buildBed(woodDarkMat, mattressMat, blanket1Mat, pillowMat, true);
  bed1.position.set(-8.9, 0.2, -3.75);
  houseGroup.add(bed1);

  const wardrobe = createBox(0.62, 2.1, 1.7, woodDarkMat);
  wardrobe.position.set(-12.5, 1.25, -1.2);
  houseGroup.add(wardrobe);

  // --- BANHEIRO DA SUÍTE (privada, chuveiro, pia) ---
  const toilet1 = buildToilet(ceramicMat, chromeMat);
  toilet1.position.set(-10.85, 0.2, -4.55);
  houseGroup.add(toilet1);

  const shower1 = buildShower(tileBathMat, chromeMat, glassMat);
  shower1.position.set(-12.38, 0.2, -4.38);
  houseGroup.add(shower1);

  const sink1 = buildBathroomSink(ceramicMat, woodDarkMat, chromeMat);
  sink1.position.set(-12.55, 0.2, -3.05);
  sink1.rotation.y = Math.PI / 2;
  houseGroup.add(sink1);

  // --- BANHEIRO SOCIAL (privada, chuveiro, pia) ---
  const toilet2 = buildToilet(ceramicMat, chromeMat);
  toilet2.position.set(-5.6, 0.2, -4.55);
  houseGroup.add(toilet2);

  const shower2 = buildShower(tileBathMat, chromeMat, glassMat);
  shower2.position.set(-6.92, 0.2, -4.38);
  houseGroup.add(shower2);

  const sink2 = buildBathroomSink(ceramicMat, woodDarkMat, chromeMat);
  sink2.position.set(-5.4, 0.2, -3.0);
  sink2.rotation.y = -Math.PI / 2;
  houseGroup.add(sink2);

  // --- QUARTO 2 ---
  const blanket2Mat = new THREE.MeshStandardMaterial({ color: 0x5c7c58, roughness: 0.88 });
  const bed2 = buildBed(woodDarkMat, mattressMat, blanket2Mat, pillowMat, false);
  bed2.position.set(-2.2, 0.2, -3.75);
  houseGroup.add(bed2);

  const desk = createBox(0.65, 0.76, 1.25, woodDarkMat);
  desk.position.set(-1.55, 0.58, -1.3);
  houseGroup.add(desk);

  // Luzes internas suaves para realismo nos cômodos
  const salaLight = new THREE.PointLight(0xffe9c7, 0.9, 9, 1.5);
  salaLight.position.set(-9.5, 2.6, 2.5);
  houseGroup.add(salaLight);

  const cozinhaLight = new THREE.PointLight(0xfff5e4, 0.9, 9, 1.5);
  cozinhaLight.position.set(-3.8, 2.6, 2.5);
  houseGroup.add(cozinhaLight);

  // --- TELHADO REALISTA (Alternável para inspeção interna) ---
  const roofGroup = new THREE.Group();
  roofGroup.name = 'HouseRoof';
  const roofMat = new THREE.MeshStandardMaterial({
    map: textures.roofTile.map,
    normalMap: textures.roofTile.normalMap,
    roughnessMap: textures.roofTile.roughnessMap,
    roughness: 0.72,
  });

  const slopeLeft = createBox(12.8, 0.14, 5.9, roofMat);
  slopeLeft.position.set(-7, 3.65, -2.6);
  slopeLeft.rotation.x = -0.32;
  roofGroup.add(slopeLeft);

  const slopeRight = createBox(12.8, 0.14, 5.9, roofMat);
  slopeRight.position.set(-7, 3.65, 2.6);
  slopeRight.rotation.x = 0.32;
  roofGroup.add(slopeRight);

  const ridge = createBox(12.9, 0.18, 0.28, roofMat);
  ridge.position.set(-7, 4.55, 0);
  roofGroup.add(ridge);

  // Começa visível; o usuário pode alternar pelo botão 🏠 para ver o interior de cima
  houseGroup.add(roofGroup);
  scene.add(houseGroup);

  return {
    group: houseGroup,
    setRoofVisible(visible) {
      roofGroup.visible = Boolean(visible);
    },
    isRoofVisible() {
      return roofGroup.visible;
    },
    update(elapsed) {
      tvUniforms.uTime.value = elapsed;
    },
  };
}
