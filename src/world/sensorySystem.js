import * as THREE from 'three';

const LANDMARKS = {
  shop: new THREE.Vector3(8, 0, 0),
  poco: new THREE.Vector3(0.5, 0, 8.5),
  plantio: new THREE.Vector3(2.5, 0, -4.5),
  abrigo: new THREE.Vector3(-4.5, 0, -1.5),
};

export function resolveTargetPosition(alvo, observerPos, currentPos) {
  if (!alvo) return null;
  const norm = String(alvo).toLowerCase();
  if (norm.includes('poço') || norm.includes('poco')) return LANDMARKS.poco.clone();
  if (norm.includes('armaz') || norm.includes('loja') || norm.includes('mercado')) return LANDMARKS.shop.clone();
  if (norm.includes('abrigo') || norm.includes('casa') || norm.includes('porta') || norm.includes('sof')) return LANDMARKS.abrigo.clone();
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

export function collectSensoryPerception({ characterPos, cameraPos, well, farmAndBuild, economy = null, autonomy = null }) {
  const distShop = characterPos.distanceTo(LANDMARKS.shop);
  const distPoco = characterPos.distanceTo(LANDMARKS.poco);
  const distPlantio = characterPos.distanceTo(LANDMARKS.plantio);
  const distAbrigo = characterPos.distanceTo(LANDMARKS.abrigo);
  const distObservador = Math.hypot(cameraPos.x - characterPos.x, cameraPos.z - characterPos.z);

  const plots = Array.from(farmAndBuild.manager.plots.values());
  const wateredCount = plots.filter((p) => p.watered).length;
  const plantedCount = plots.filter((p) => p.plantType !== null).length;
  const treeCount = plots.filter((p) => p.plantType === 'tree').length;
  const blocksCount = farmAndBuild.manager.blocks.size;

  const sensory = {
    distShop: Number(distShop.toFixed(1)),
    distPoco: Number(distPoco.toFixed(1)),
    distPlantio: Number(distPlantio.toFixed(1)),
    distAbrigo: Number(distAbrigo.toFixed(1)),
    distObservador: Number(distObservador.toFixed(1)),
    wellWaterLiters: well.machine.waterLiters,
    money: economy?.money ?? 0,
    inventory: economy ? { ...economy.inventory } : {},
    autonomyStatus: autonomy?.status || 'Observando o terreno',
    farmPlotsCount: plots.length,
    wateredCount,
    plantedCount,
    treeCount,
    blocksCount,
  };

  const sensoryText = [
    '- Ambiente: terreno rural aberto, sem casa ou plantação pronta.',
    `- Armazém de suprimentos: a ${sensory.distShop} metros (local para comprar alimento, sementes e materiais; saldo atual: $${Math.floor(sensory.money)}).`,
    `- Poço com balde e sarilho: a ${sensory.distPoco} metros (água disponível: ${sensory.wellWaterLiters} litros).`,
    `- Área de cultivo: ${sensory.farmPlotsCount} lotes existentes (${wateredCount} úmidos, ${plantedCount} plantados, ${treeCount} árvores jovens).`,
    `- Materiais e alimentos no inventário: ${JSON.stringify(sensory.inventory)}.`,
    `- Abrigo: ainda não construído; local planejado a ${sensory.distAbrigo} metros.`,
    `- Estruturas construídas em blocos: ${blocksCount}.`,
    `- Atividade autônoma atual: ${sensory.autonomyStatus}.`,
    `- Presença próxima: há uma pessoa/observador a cerca de ${sensory.distObservador} metros de distância.`,
  ].join('\n');

  return { sensory, sensoryText };
}
