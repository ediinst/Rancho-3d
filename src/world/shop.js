import * as THREE from 'three';

export function createShop(scene, position = new THREE.Vector3(8, 0, 0)) {
  const group = new THREE.Group();
  group.name = 'RanchoShop';
  group.position.copy(position);

  const wood = new THREE.MeshStandardMaterial({ color: 0x775137, roughness: 0.82 });
  const darkWood = new THREE.MeshStandardMaterial({ color: 0x3f2c20, roughness: 0.86 });
  const plaster = new THREE.MeshStandardMaterial({ color: 0xd8c7a5, roughness: 0.94 });
  const roof = new THREE.MeshStandardMaterial({ color: 0x4c5542, roughness: 0.9 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x414b50, metalness: 0.45, roughness: 0.5 });

  function box(w, h, d, material, x, y, z, castShadow = true) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }

  // Corpo simples de venda, aberto na frente para leitura imediata do ponto comercial.
  box(4.2, 2.35, 3.0, plaster, 0, 1.18, 0);
  box(4.45, 0.22, 3.25, darkWood, 0, 2.38, 0);
  const roofMesh = box(4.9, 0.22, 3.8, roof, 0, 3.0, 0);
  roofMesh.rotation.z = -0.035;

  for (const x of [-1.95, 1.95]) {
    box(0.18, 2.9, 0.18, darkWood, x, 1.48, 1.58);
    box(0.18, 2.9, 0.18, darkWood, x, 1.48, -1.58);
  }

  box(4.1, 0.18, 0.72, wood, 0, 1.05, 1.73);
  box(3.5, 0.12, 0.55, darkWood, 0, 1.22, 1.73);
  box(0.14, 0.55, 0.14, metal, -1.45, 0.3, 1.78);
  box(0.14, 0.55, 0.14, metal, 1.45, 0.3, 1.78);

  const sign = box(2.5, 0.58, 0.12, darkWood, 0, 2.55, 1.7);
  sign.name = 'ShopSign';

  const signCanvas = document.createElement('canvas');
  signCanvas.width = 512;
  signCanvas.height = 128;
  const ctx = signCanvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#3f2c20';
    ctx.fillRect(0, 0, 512, 128);
    ctx.fillStyle = '#f4e8cc';
    ctx.font = 'bold 54px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ARMAZÉM', 256, 64);
    const texture = new THREE.CanvasTexture(signCanvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const signFace = new THREE.Mesh(
      new THREE.PlaneGeometry(2.42, 0.5),
      new THREE.MeshBasicMaterial({ map: texture })
    );
    signFace.position.set(0, 2.55, 1.77);
    group.add(signFace);
  }

  scene.add(group);

  const interactionPoint = new THREE.Vector3(position.x - 2.8, 0, position.z + 1.6);
  return {
    group,
    position: position.clone(),
    interactionPoint,
    update() {},
  };
}
