import * as THREE from 'three';
import { resolveTargetPosition } from '../world/sensorySystem.js';

export class CharacterController {
  constructor(characterShell) {
    this.shell = characterShell;
    this.joints = characterShell.getJoints();
    this.root = characterShell.root;

    this.physicalState = {
      energia: 86,
      sede: 28,
      fome: 22,
      humor: 'curioso',
    };

    this.targetPos = null;
    this.currentIntent = 'olhar_ao_redor';
    this.walkPhase = 0;
    this.intentTimer = 0;
  }

  getPhysicalText() {
    const p = this.physicalState;
    return [
      `- Energia: ${Math.round(p.energia)}%`,
      `- Sede: ${Math.round(p.sede)}%`,
      `- Fome: ${Math.round(p.fome)}%`,
      `- Humor atual: ${p.humor}`,
    ].join('\n');
  }

  applyBrainAction(abaDialogo, cameraPos) {
    if (!abaDialogo) return;
    if (abaDialogo.tom_de_voz) {
      this.physicalState.humor = abaDialogo.tom_de_voz;
    }

    const acao = abaDialogo.acao_fisica_3d || {};
    this.currentIntent = acao.intencao || 'olhar_ao_redor';
    this.intentTimer = 4.5;

    if (this.currentIntent === 'recuar') {
      const away = new THREE.Vector3(
        this.root.position.x - cameraPos.x,
        0,
        this.root.position.z - cameraPos.z
      );
      if (away.lengthSq() > 0.01) {
        away.normalize().multiplyScalar(2.2);
        this.targetPos = this.clampToSafeWalkable(this.root.position.clone().add(away));
      }
      return;
    }

    const resolved = resolveTargetPosition(acao.alvo, cameraPos, this.root.position);
    if (resolved && ['aproximar-se', 'caminhar_para', 'pegar_objeto', 'sentar'].includes(this.currentIntent)) {
      this.targetPos = this.clampToSafeWalkable(resolved);
    } else if (this.currentIntent === 'caminhar_para' && !resolved) {
      // Passeio curto autônomo pelo pátio
      const angle = Math.random() * Math.PI * 2;
      const candidate = new THREE.Vector3(
        this.root.position.x + Math.cos(angle) * 2.5,
        0,
        this.root.position.z + Math.sin(angle) * 2.5
      );
      this.targetPos = this.clampToSafeWalkable(candidate);
    }
  }

  clampToSafeWalkable(pos) {
    const clamped = pos.clone();
    clamped.x = Math.max(-15, Math.min(12, clamped.x));
    clamped.z = Math.max(-10, Math.min(13, clamped.z));
    clamped.y = 0;

    // Evita atravessar paredes externas da casa (-13..-1, -5..5)
    if (clamped.x > -13.4 && clamped.x < -0.6 && clamped.z > -5.4 && clamped.z < 5.4) {
      clamped.z = 5.55;
    }
    // Evita entrar dentro da parede de pedra do poço (0.5, 8.5)
    const wellCenter = new THREE.Vector2(0.5, 8.5);
    const p2 = new THREE.Vector2(clamped.x, clamped.z);
    if (p2.distanceTo(wellCenter) < 1.45) {
      p2.sub(wellCenter).normalize().multiplyScalar(1.5).add(wellCenter);
      clamped.x = p2.x;
      clamped.z = p2.y;
    }
    return clamped;
  }

  update(dt, elapsed) {
    // Evolução lenta do estado fisiológico
    this.physicalState.sede = Math.min(100, this.physicalState.sede + dt * 0.35);
    this.physicalState.fome = Math.min(100, this.physicalState.fome + dt * 0.22);
    this.physicalState.energia = Math.max(10, this.physicalState.energia - dt * 0.14);

    let isMoving = false;
    if (this.targetPos) {
      const toTarget = new THREE.Vector3(
        this.targetPos.x - this.root.position.x,
        0,
        this.targetPos.z - this.root.position.z
      );
      const dist = toTarget.length();
      if (dist > 0.12) {
        isMoving = true;
        const speed = 1.45;
        toTarget.normalize();
        this.root.position.addScaledVector(toTarget, Math.min(dist, speed * dt));
        const desiredYaw = Math.atan2(toTarget.x, toTarget.z);
        // Rotação suave
        let diff = desiredYaw - this.root.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.root.rotation.y += diff * Math.min(1, dt * 7);
      } else {
        this.targetPos = null;
        // Se chegou perto do poço com sede, alivia sede
        if (Math.hypot(this.root.position.x - 0.5, this.root.position.z - 8.5) < 2.2 && this.physicalState.sede > 50) {
          this.physicalState.sede = Math.max(10, this.physicalState.sede - 45);
        }
        // Se chegou perto da casa cansado, recupera energia
        if (Math.hypot(this.root.position.x - -7, this.root.position.z - 5.4) < 2.2 && this.physicalState.energia < 50) {
          this.physicalState.energia = Math.min(95, this.physicalState.energia + 35);
        }
      }
    }

    const { pelvis, spine, head, leftArm, rightArm, leftLeg, rightLeg } = this.joints;
    this.intentTimer = Math.max(0, this.intentTimer - dt);

    if (isMoving) {
      this.walkPhase += dt * 7.2;
      const swing = Math.sin(this.walkPhase) * 0.48;
      leftLeg.hip.rotation.x = swing;
      rightLeg.hip.rotation.x = -swing;
      leftLeg.knee.rotation.x = Math.max(0, -Math.cos(this.walkPhase) * 0.45);
      rightLeg.knee.rotation.x = Math.max(0, Math.cos(this.walkPhase) * 0.45);
      leftArm.shoulder.rotation.x = -swing * 0.7;
      rightArm.shoulder.rotation.x = swing * 0.7;
      pelvis.position.y = 0.94 + Math.abs(Math.sin(this.walkPhase)) * 0.025;
      head.rotation.y = Math.sin(elapsed * 0.9) * 0.08;
    } else {
      // Respiração idle e gestos de intenção
      const lerpFactor = Math.min(1, dt * 6);
      leftLeg.hip.rotation.x = THREE.MathUtils.lerp(leftLeg.hip.rotation.x, 0, lerpFactor);
      rightLeg.hip.rotation.x = THREE.MathUtils.lerp(rightLeg.hip.rotation.x, 0, lerpFactor);
      leftLeg.knee.rotation.x = THREE.MathUtils.lerp(leftLeg.knee.rotation.x, 0, lerpFactor);
      rightLeg.knee.rotation.x = THREE.MathUtils.lerp(rightLeg.knee.rotation.x, 0, lerpFactor);

      const breathe = Math.sin(elapsed * 2.1) * 0.015;
      pelvis.position.y = 0.94 + breathe * 0.4;
      spine.rotation.x = breathe;

      const targetPointArm = this.intentTimer > 0 && (this.currentIntent === 'apontar' || this.currentIntent === 'pegar_objeto') ? -1.05 : 0.04;
      rightArm.shoulder.rotation.x = THREE.MathUtils.lerp(rightArm.shoulder.rotation.x, targetPointArm, lerpFactor);
      leftArm.shoulder.rotation.x = THREE.MathUtils.lerp(leftArm.shoulder.rotation.x, Math.sin(elapsed * 1.4) * 0.04, lerpFactor);

      const lookSweep = this.intentTimer > 0 && this.currentIntent === 'olhar_ao_redor'
        ? Math.sin(elapsed * 1.9) * 0.42
        : Math.sin(elapsed * 0.7) * 0.14;
      head.rotation.y = THREE.MathUtils.lerp(head.rotation.y, lookSweep, lerpFactor);
    }
  }
}
