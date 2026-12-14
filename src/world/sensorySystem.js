import * as THREE from 'three';

const LANDMARKS = {
  casa: new THREE.Vector3(-7, 0, 5.4),
  sala: new THREE.Vector3(-9.5, 0, 3.2),
  cozinha: new THREE.Vector3(-3.8, 0, 3.2),
  poco: new THREE.Vector3(0.5, 0, 7.0),
  plantio: new THREE.Vector3(1.6, 0, 0.5),
};

export function resolveTargetPosition(alvo, observerPos, currentPos) {
  if (!alvo) return null;
  const norm = String(alvo).toLowerCase();
  if (norm.includes('poço') || norm.includes('poco')) return LANDMARKS.poco.clone();
  if (norm.includes('casa') || norm.includes('porta') || norm.includes('sof')) return LANDMARKS.casa.clone();
  if (norm.includes('sala')) return LANDMARKS.sala.clone();
  if (norm.includes('cozinha')) return LANDMARKS.cozinha.clone();
  if (norm.includes('plant') || norm.includes('terra') || norm.includes('canteiro')) return LANDMARKS.plantio.clone();
  if (norm.includes('observador') || norm.includes('pessoa') || norm.includes('você')) {
    const dir = new THREE.Vector3(observerPos.x - currentPos.x, 0, observerPos.z - currentPos.z);
    if (dir.length() > 2.2) {
      dir.normalize().multiplyScalar(Math.min(2.2, dir.length() - 1.5));
      return currentPos.clone().add(dir);
    }
    return null;
  }
  return null;
}

export function collectSensoryPerception({ characterPos, cameraPos, well, farmAndBuild }) {
  const distCasa = characterPos.distanceTo(LANDMARKS.casa);
  const distPoco = characterPos.distanceTo(LANDMARKS.poco);
  const distPlantio = characterPos.distanceTo(LANDMARKS.plantio);
  const distObservador = Math.hypot(cameraPos.x - characterPos.x, cameraPos.z - characterPos.z);

  const plots = Array.from(farmAndBuild.manager.plots.values());
  const wateredCount = plots.filter((p) => p.watered).length;
  const plantedCount = plots.filter((p) => p.plantType !== null).length;
  const treeCount = plots.filter((p) => p.plantType === 'tree').length;
  const blocksCount = farmAndBuild.manager.blocks.size;

  const sensory = {
    distCasa: Number(distCasa.toFixed(1)),
    distPoco: Number(distPoco.toFixed(1)),
    distPlantio: Number(distPlantio.toFixed(1)),
    distObservador: Number(distObservador.toFixed(1)),
    wellWaterLiters: well.machine.waterLiters,
    farmPlotsCount: plots.length,
    wateredCount,
    plantedCount,
    treeCount,
    blocksCount,
  };

  const sensoryText = [
    `- Clima e ambiente: Dia claro, brisa leve balançando a grama e as copas das árvores.`,
    `- Casa próxima: a ${sensory.distCasa} metros (possui sala com sofá e janela, cozinha, quartos e banheiros).`,
    `- Poço de pedra com sarilho e balde: a ${sensory.distPoco} metros (água já recolhida visível ao lado: ${sensory.wellWaterLiters} litros).`,
    `- Área de terra arada (${farmAndBuild.manager.farmCols}x${farmAndBuild.manager.farmRows} canteiros): a ${sensory.distPlantio} metros (${wateredCount} úmidos, ${plantedCount} plantados, ${treeCount} árvores jovens).`,
    `- Blocos empilhados por perto: ${blocksCount}.`,
    `- Presença próxima: há uma pessoa/observador a cerca de ${sensory.distObservador} metros de distância.`,
  ].join('\n');

  return { sensory, sensoryText };
}
