import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { WELL_STATES, WellStateMachine } from '../src/world/wellLogic.js';
import { WorldGridManager } from '../src/world/gridLogic.js';
import { EconomyStore } from '../src/world/economy.js';
import { AutonomyEngine } from '../src/world/autonomy.js';
import { parseStrictBrainResponse } from '../src/brain/brainPrompt.js';
import { BrainMemoryStore, LocalCognitiveEngine } from '../src/brain/brainLogic.js';

const rootDir = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

// 1. Teste da máquina de estados do poço
{
  const well = new WellStateMachine(0);
  assert.equal(well.state, WELL_STATES.IDLE_TOP);

  const r1 = well.trigger();
  assert.equal(r1.action, 'lowering');
  assert.equal(well.state, WELL_STATES.LOWERING);

  for (let i = 0; i < 40; i++) well.step(0.05);
  assert.equal(well.state, WELL_STATES.FILLING);

  for (let i = 0; i < 25; i++) well.step(0.05);
  assert.equal(well.state, WELL_STATES.RAISING);

  for (let i = 0; i < 45; i++) well.step(0.05);
  assert.equal(well.state, WELL_STATES.READY_TO_COLLECT);

  const r2 = well.trigger();
  assert.equal(r2.action, 'collected');
  assert.equal(well.waterLiters, 10);
  assert.equal(well.state, WELL_STATES.IDLE_TOP);

  assert.equal(well.consumeWater(2), true);
  assert.equal(well.waterLiters, 8);
  assert.equal(well.consumeWater(20), false);
  well.reset();
  assert.equal(well.state, WELL_STATES.IDLE_TOP);
  assert.equal(well.waterLiters, 0);
}

// 2. Teste do terreno vazio, criação progressiva de cultivo, colheita e construção
{
  const grid = new WorldGridManager();
  assert.equal(grid.farmCols, 0);
  assert.equal(grid.farmRows, 0);
  assert.equal(grid.plots.size, 0);

  const firstFarm = grid.createStarterFarm(2, 2);
  assert.equal(firstFarm.cols, 2);
  assert.equal(firstFarm.rows, 2);
  assert.equal(firstFarm.total, 4);

  const exp1 = grid.expandFarm('east');
  assert.equal(exp1.cols, 3);
  assert.equal(exp1.rows, 2);
  assert.equal(exp1.total, 6);

  const exp2 = grid.expandFarm('south');
  assert.equal(exp2.cols, 3);
  assert.equal(exp2.rows, 3);
  assert.equal(exp2.total, 9);

  assert.equal(grid.waterPlot(2, -5), true);
  assert.equal(grid.plantAt(2, -5, 'crop'), true);
  for (let i = 0; i < 180; i++) grid.stepGrowth(0.05);
  assert.equal(grid.plots.get('2,-5').growth, 1);
  const harvested = grid.harvestAt(2, -5);
  assert.equal(harvested.plantType, 'crop');
  assert.equal(grid.plots.get('2,-5').plantType, null);

  assert.equal(grid.placeBlock(0, 0, 8, 'stone').ok, false);
  assert.equal(grid.placeBlock(8, 0, 0, 'stone').ok, false);
  assert.equal(grid.placeBlock(10, 0, 10, 'wood').ok, true);
  assert.equal(grid.placeBlock(10, 1, 10, 'brick').ok, true);
  assert.equal(grid.blocks.size, 2);

  const exported = grid.exportState();
  const grid2 = new WorldGridManager();
  grid2.importState(exported);
  assert.equal(grid2.plots.size, 9);
  assert.equal(grid2.blocks.size, 2);
  assert.throws(() => grid2.importState({ schemaVersion: 999 }), /inválido|incompatível/i);
}

// 3. Teste de economia: compras, consumo, vendas, ganhos e persistência
{
  const economy = new EconomyStore();
  assert.equal(economy.money, 120);
  assert.equal(economy.buy('meal', 1).ok, true);
  assert.equal(economy.money, 102);
  assert.equal(economy.consume('meal', 1), true);
  assert.equal(economy.consume('meal', 1), false);
  assert.equal(economy.buy('seeds', 2).ok, true);
  assert.equal(economy.getQuantity('seeds'), 2);
  assert.equal(economy.add('crop', 1), true);
  assert.equal(economy.sell('crop', 1).total, 24);
  assert.equal(economy.earn(18, 'trabalho'), true);
  assert.equal(economy.buy('wood', 100).ok, false);

  const snapshot = economy.exportState();
  const restored = new EconomyStore(snapshot);
  assert.equal(restored.money, economy.money);
  assert.deepEqual(restored.inventory, economy.inventory);
  restored.reset();
  assert.equal(restored.money, 120);
  assert.deepEqual(restored.inventory, { meal: 0, seeds: 0, wood: 0, stone: 0, crop: 0 });
}

// 4. Teste do planejador autônomo: sede alta prioriza a fonte de água
{
  const economy = new EconomyStore();
  const character = {
    root: { position: { x: 3.4, y: 0, z: 3.2 } },
    physicalState: { energia: 100, sede: 80, fome: 20 },
    targetPos: null,
  };
  const well = { machine: new WellStateMachine(0) };
  const manager = new WorldGridManager();
  const farmAndBuild = { manager, syncPlotsVisuals() {}, syncBlocksVisuals() {} };
  const autonomy = new AutonomyEngine({
    economy,
    characterController: character,
    well,
    farmAndBuild,
    shop: { interactionPoint: { x: 5.2, y: 0, z: 1.6 } },
  });
  for (let i = 0; i < 31; i++) autonomy.update(0.05);
  assert.equal(autonomy.current.type, 'drink');
  assert.equal(autonomy.phase, 'travel');
  assert.equal(character.targetPos.x, 0.5);
  assert.equal(autonomy.exportState().schemaVersion, 1);
  autonomy.reset();
  assert.equal(autonomy.phase, 'idle');
  assert.equal(autonomy.current, null);
  assert.equal(character.targetPos, null);
}

// 5. Teste do Parser JSON estrito do cérebro
{
  const validRaw = '```json\n' + JSON.stringify({
    aba_dialogo: {
      fala: 'Que lugar é este?',
      tom_de_voz: 'cauteloso',
      expressao_facial: 'olhar atento',
      acao_fisica_3d: { intencao: 'olhar_ao_redor', alvo: 'casa', descricao_movimento: 'Olha ao redor.' },
    },
    menu_oculto_aprendizado: {
      houve_novo_aprendizado: true,
      resumo_do_que_aprendeu: 'Casa próxima',
      categoria: 'mundo_fisico',
      por_que_aprendeu: 'Segurança',
      como_chegou_nesse_aprendizado: ['Passo 1', 'Passo 2'],
      nivel_de_certeza: '85%',
    },
    edicao_cerebro: {
      alterou_cerebro: true,
      operacoes: [
        { acao: 'ADD', secao: 'conhecimentos_mundo', chave: 'casa', valor_anterior: null, novo_valor: 'Casa de abrigo', motivo_da_edicao: 'Obs' },
      ],
    },
  }) + '\n```';

  const parsed = parseStrictBrainResponse(validRaw);
  assert.equal(parsed.aba_dialogo.fala, 'Que lugar é este?');
  assert.equal(parsed.edicao_cerebro.operacoes.length, 1);

  assert.throws(() => parseStrictBrainResponse('{"aba_dialogo": {}}'), /incompleto/i);
}

// 6. Teste da Memória do Cérebro + Motor Cognitivo Local (aprende e reutiliza sem API)
{
  const store = new BrainMemoryStore();
  const engine = new LocalCognitiveEngine(store);
  const sensory = { farmPlotsCount: 0, plantedCount: 0 };
  const physical = { energia: 90, sede: 20, fome: 15, humor: 'curioso' };

  // Despertar inicial (sem API)
  const t1 = engine.thinkLocally(sensory, physical, '');
  assert.equal(t1.edicao_cerebro.alterou_cerebro, true);
  store.applyOperations(t1.edicao_cerebro.operacoes);
  assert.ok(store.hasKnowledge('conhecimentos_mundo', 'ambiente_inicial'));

  // Ensinar nome -> aprende e salva em identidade
  const t2 = engine.thinkLocally(sensory, physical, 'Seu nome é Rafael');
  store.applyOperations(t2.edicao_cerebro.operacoes);
  assert.equal(store.sections.identidade.nome_proprio, 'Rafael');

  // Simular conhecimento aprendido via API sobre "enxada" e verificar que NÃO precisa de API depois
  store.applyOperations([
    {
      acao: 'ADD',
      secao: 'habilidades',
      chave: 'uso_enxada',
      valor_anterior: null,
      novo_valor: 'Uso a enxada para afofar a terra antes de plantar sementes.',
      motivo_da_edicao: 'Aprendido em turno anterior.',
    },
  ]);
  assert.equal(engine.needsApiLearning(sensory, 'Para que serve a enxada?'), false);
  const t3 = engine.thinkLocally(sensory, physical, 'Para que serve a enxada?');
  assert.ok(t3.aba_dialogo.fala.includes('enxada'));
  assert.equal(t3.menu_oculto_aprendizado.houve_novo_aprendizado, false);

  // Sede alta -> aprende sobre o poço na 1ª vez, e na 2ª vez já sabe sem aprender de novo
  const thirsty = { energia: 85, sede: 75, fome: 20, humor: 'cansado' };
  const t4 = engine.thinkLocally(sensory, thirsty, '');
  assert.equal(t4.menu_oculto_aprendizado.houve_novo_aprendizado, true);
  store.applyOperations(t4.edicao_cerebro.operacoes);
  const t5 = engine.thinkLocally(sensory, thirsty, '');
  assert.equal(t5.menu_oculto_aprendizado.houve_novo_aprendizado, false);

  // Export/Import + DELETE
  const snap = store.exportState();
  const store2 = new BrainMemoryStore();
  store2.importState(snap);
  assert.equal(store2.sections.identidade.nome_proprio, 'Rafael');
  store2.applyOperations([{ acao: 'DELETE', secao: 'habilidades', chave: 'uso_enxada' }]);
  assert.equal(store2.hasKnowledge('habilidades', 'uso_enxada'), false);
}

// 7. Integridade de IDs entre index.html e módulos JS
{
  const html = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
  const mainJs = fs.readFileSync(path.join(rootDir, 'src/main.js'), 'utf8');
  const hudJs = fs.readFileSync(path.join(rootDir, 'src/ui/hud.js'), 'utf8');
  const idMatches = [...mainJs.matchAll(/getElementById\(['"]([^'"]+)['"]\)/g), ...hudJs.matchAll(/getElementById\(['"]([^'"]+)['"]\)/g)];
  for (const m of idMatches) {
    assert.ok(html.includes(`id="${m[1]}"`), `ID ausente no index.html: ${m[1]}`);
  }
}


// 8. Contrato de inicialização visual e motor gráfico local
{
  const html = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
  const mainJs = fs.readFileSync(path.join(rootDir, 'src/main.js'), 'utf8');
  const importMapStart = html.indexOf('<script type="importmap">');
  const importMapBodyStart = html.indexOf('>', importMapStart) + 1;
  const importMapEnd = html.indexOf('</script>', importMapBodyStart);
  assert.ok(importMapStart >= 0 && importMapEnd > importMapBodyStart, 'Import map do motor gráfico ausente.');
  const imports = JSON.parse(html.slice(importMapBodyStart, importMapEnd)).imports;
  assert.equal(imports.three, './vendor/three/build/three.module.js');
  assert.equal(imports['three/addons/'], './vendor/three/examples/jsm/');
  assert.ok(mainJs.includes('CAMERA_PRESETS.character.pos'), 'A câmera inicial deve enquadrar o habitante.');
  assert.ok(mainJs.includes('characterShell.root.visible = true'), 'O habitante deve iniciar visível.');
  assert.match(html, /id="dialogue-panel" class="dialogue-panel hidden"/, 'O diálogo deve iniciar recolhido.');
  assert.ok(fs.existsSync(path.join(rootDir, 'vendor/three/build/three.module.js')), 'Build local Three.js ausente.');
  assert.ok(fs.existsSync(path.join(rootDir, 'vendor/three/examples/jsm/controls/OrbitControls.js')), 'OrbitControls local ausente.');
  assert.ok(fs.existsSync(path.join(rootDir, 'vendor/three/LICENSE')), 'Licença Three.js ausente.');
}

console.log('Todos os testes automatizados (mundo 3D + cérebro híbrido + inicialização visual) passaram com sucesso!');
