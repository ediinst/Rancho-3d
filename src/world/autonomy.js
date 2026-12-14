import { WELL_STATES } from './wellLogic.js';

const SHOP_APPROACH = Object.freeze({ x: 5.2, y: 0, z: 1.6 });
const WELL_APPROACH = Object.freeze({ x: 0.5, y: 0, z: 6.25 });
const FARM_APPROACH = Object.freeze({ x: 2.5, y: 0, z: -3.5 });
const SHELTER_APPROACH = Object.freeze({ x: -3.5, y: 0, z: -1.5 });

export class AutonomyEngine {
  constructor({ economy, characterController, well, farmAndBuild, shop, onPersist = () => {}, onStateChange = () => {} }) {
    this.economy = economy;
    this.character = characterController;
    this.well = well;
    this.farmAndBuild = farmAndBuild;
    this.shop = shop;
    this.shopApproach = shop?.interactionPoint ? { x: shop.interactionPoint.x, y: 0, z: shop.interactionPoint.z } : { ...SHOP_APPROACH };
    this.onPersist = onPersist;
    this.onStateChange = onStateChange;
    this.phase = 'idle';
    this.current = null;
    this.cooldown = 1.5;
    this.elapsed = 0;
    this.completedActions = 0;
    this.shelterBuilt = false;
    this.status = 'Observando o terreno';
    this.lastDecision = 'observar';
  }

  reset() {
    this.phase = 'idle';
    this.current = null;
    this.cooldown = 1.5;
    this.elapsed = 0;
    this.completedActions = 0;
    this.shelterBuilt = false;
    this.lastDecision = 'observar';
    this.character.targetPos = null;
    this._setStatus('Observando o terreno');
    this.onPersist();
  }

  update(dt) {
    const step = Math.min(Math.max(Number(dt) || 0, 0), 0.05);
    this.elapsed += step;
    this.cooldown = Math.max(0, this.cooldown - step);

    if (this.phase === 'travel') {
      this._updateTravel();
      return;
    }
    if (this.phase === 'perform') {
      this._updateAction(step);
      return;
    }
    if (this.cooldown <= 0) this._decide();
  }

  _updateTravel() {
    if (!this.current) return this._complete('Ação cancelada');
    const target = this.current.target;
    const dx = target.x - this.character.root.position.x;
    const dz = target.z - this.character.root.position.z;
    if (Math.hypot(dx, dz) <= 1.05) {
      this.character.targetPos = null;
      this.phase = 'perform';
      this.current.timer = this.current.duration || 1;
      this._setStatus(this.current.label);
    }
  }

  _updateAction(dt) {
    if (!this.current) return this._complete('Ação cancelada');

    if (this.current.type === 'drink') {
      this._tryDrinkFromWell();
      return;
    }

    this.current.timer -= dt;
    if (this.current.timer > 0) return;

    switch (this.current.type) {
      case 'eat':
        if (this.economy.consume('meal', 1)) {
          this.character.physicalState.fome = Math.max(5, this.character.physicalState.fome - 62);
          this._complete('Refeição concluída');
        } else {
          this._complete('Sem alimento no inventário');
        }
        break;
      case 'buyMeal': {
        const result = this.economy.buy('meal', 1);
        if (result.ok && this.character.physicalState.fome >= 45) {
          this.economy.consume('meal', 1);
          this.character.physicalState.fome = Math.max(5, this.character.physicalState.fome - 58);
        }
        this._complete(result.ok ? 'Comprou comida e se alimentou' : result.reason);
        break;
      }
      case 'work':
        this.economy.earn(18, 'serviço no armazém');
        this.character.physicalState.energia = Math.max(10, this.character.physicalState.energia - 7);
        this._complete('Trabalho concluído: +$18');
        break;
      case 'rest':
        this.character.physicalState.energia = Math.min(100, this.character.physicalState.energia + 38);
        this._complete('Descanso concluído');
        break;
      case 'buySeeds': {
        const result = this.economy.buy('seeds', 2);
        this._complete(result.ok ? 'Comprou sementes para iniciar a plantação' : result.reason);
        break;
      }
      case 'plant':
        this._plantOneSeed();
        break;
      case 'harvest':
        this._harvestOneCrop();
        break;
      case 'sellCrop': {
        const result = this.economy.sell('crop', this.economy.getQuantity('crop'));
        this._complete(result.ok ? `Vendeu a colheita: +$${result.total}` : result.reason);
        break;
      }
      case 'buyWood': {
        const result = this.economy.buy('wood', 8);
        this._complete(result.ok ? 'Comprou madeira para construir abrigo' : result.reason);
        break;
      }
      case 'buildShelter':
        this._buildShelter();
        break;
      default:
        this._complete('Ação concluída');
    }
  }

  _tryDrinkFromWell() {
    const machine = this.well.machine;
    if (machine.waterLiters >= 2) {
      machine.consumeWater(2);
      this.character.physicalState.sede = Math.max(5, this.character.physicalState.sede - 68);
      this._complete('Bebeu água do poço');
      return;
    }

    if (machine.state === WELL_STATES.READY_TO_COLLECT) {
      machine.trigger();
      if (machine.consumeWater(2)) {
        this.character.physicalState.sede = Math.max(5, this.character.physicalState.sede - 68);
        this._complete('Retirou água e bebeu');
      } else {
        this._setStatus('O poço não forneceu água suficiente');
        this._complete('Água indisponível');
      }
      return;
    }

    if (machine.state === WELL_STATES.IDLE_TOP && !this.current.pumpStarted) {
      machine.trigger();
      this.current.pumpStarted = true;
      this._setStatus('Retirando água do poço');
    } else {
      this._setStatus('Aguardando o balde do poço');
    }
  }

  _decide() {
    const needs = this.character.physicalState;
    const stock = this.economy.inventory;
    const manager = this.farmAndBuild.manager;

    if (needs.sede >= 58) {
      this._travel('drink', WELL_APPROACH, 'Indo buscar água', 0);
      return;
    }
    if (needs.fome >= 58) {
      if (this.economy.getQuantity('meal') > 0) {
        this._perform('eat', 'Se alimentando', 1.8);
      } else if (this.economy.canAfford(18)) {
        this._travel('buyMeal', this.shopApproach, 'Indo comprar comida', 1.2);
      } else {
        this._travel('work', this.shopApproach, 'Indo trabalhar para conseguir dinheiro', 7.5);
      }
      return;
    }
    if (needs.energia <= 22) {
      if (this.shelterBuilt) this._travel('rest', SHELTER_APPROACH, 'Indo descansar no abrigo', 8);
      else this._perform('rest', 'Descansando ao ar livre', 8);
      return;
    }

    const maturePlot = Array.from(manager.plots.values()).find((plot) => plot.plantType && plot.growth >= 1);
    if (maturePlot) {
      this._travel('harvest', { x: maturePlot.gx + 0.5, y: 0, z: maturePlot.gz + 0.5 }, 'Indo colher a plantação', 1.4);
      this.current.plot = { gx: maturePlot.gx, gz: maturePlot.gz };
      return;
    }
    if (this.economy.getQuantity('crop') > 0) {
      this._travel('sellCrop', this.shopApproach, 'Indo vender a colheita', 1.2);
      return;
    }

    const emptyPlot = Array.from(manager.plots.values()).find((plot) => !plot.plantType);
    if (stock.seeds > 0 && (manager.plots.size === 0 || emptyPlot)) {
      this._travel('plant', FARM_APPROACH, 'Indo preparar a plantação', 1.5);
      return;
    }
    if (stock.seeds === 0 && (manager.plots.size === 0 || emptyPlot) && this.economy.money >= 60) {
      this._travel('buySeeds', this.shopApproach, 'Indo comprar sementes', 1.2);
      return;
    }

    if (!this.shelterBuilt && stock.wood >= 8) {
      this._travel('buildShelter', SHELTER_APPROACH, 'Indo construir o primeiro abrigo', 2.5);
      return;
    }
    if (!this.shelterBuilt && stock.wood < 8 && this.economy.money >= 100 && manager.plots.size > 0) {
      this._travel('buyWood', this.shopApproach, 'Indo comprar madeira para o abrigo', 1.2);
      return;
    }

    this._travel('work', this.shopApproach, 'Indo trabalhar no armazém', 7.5);
  }

  _travel(type, target, label, duration = 1) {
    this.current = { type, target: { ...target }, label, duration, timer: duration };
    this.phase = 'travel';
    this.lastDecision = type;
    this.character.targetPos = { x: target.x, y: target.y || 0, z: target.z };
    this._setStatus(label);
  }

  _perform(type, label, duration = 1) {
    this.current = { type, label, duration, timer: duration };
    this.phase = 'perform';
    this.lastDecision = type;
    this._setStatus(label);
  }

  _plantOneSeed() {
    const manager = this.farmAndBuild.manager;
    if (manager.plots.size === 0) manager.createStarterFarm(2, 2);
    const plot = Array.from(manager.plots.values()).find((item) => !item.plantType);
    if (!plot || !this.economy.consume('seeds', 1)) {
      this._complete('Não foi possível plantar');
      return;
    }
    manager.plantAt(plot.gx, plot.gz, 'crop');
    this.farmAndBuild.syncPlotsVisuals();
    this._complete('Plantou sementes');
  }

  _harvestOneCrop() {
    const plot = this.current?.plot;
    if (!plot) return this._complete('Plantação não encontrada');
    const harvested = this.farmAndBuild.manager.harvestAt(plot.gx, plot.gz);
    if (harvested) this.economy.add('crop', 1);
    this.farmAndBuild.syncPlotsVisuals();
    this._complete(harvested ? 'Colheu a plantação' : 'A plantação ainda não está pronta');
  }

  _buildShelter() {
    const manager = this.farmAndBuild.manager;
    const positions = [
      [-5, 0, -2], [-4, 0, -2], [-5, 0, -1], [-4, 0, -1],
      [-5, 1, -2], [-4, 1, -2], [-5, 1, -1], [-4, 1, -1],
    ];
    let placed = 0;
    for (const [x, y, z] of positions) {
      if (this.economy.getQuantity('wood') <= 0) break;
      const result = manager.placeBlock(x, y, z, 'wood');
      if (result.ok && this.economy.consume('wood', 1)) placed++;
    }
    this.farmAndBuild.syncBlocksVisuals();
    this.shelterBuilt = placed === positions.length;
    this._complete(this.shelterBuilt ? 'Construiu um abrigo inicial' : `Abrigo parcial: ${placed}/8 blocos`);
  }

  _complete(message) {
    this.current = null;
    this.phase = 'idle';
    this.character.targetPos = null;
    this.completedActions += 1;
    this.cooldown = 2.5;
    this._setStatus(message);
    this.onPersist();
  }

  _setStatus(message) {
    this.status = String(message || '').slice(0, 100);
    this.onStateChange(this.status, this);
  }

  exportState() {
    return {
      schemaVersion: 1,
      completedActions: this.completedActions,
      shelterBuilt: this.shelterBuilt,
      lastDecision: this.lastDecision,
    };
  }

  importState(data) {
    if (!data || data.schemaVersion !== 1) throw new Error('Estado de autonomia inválido.');
    this.completedActions = Math.max(0, Number(data.completedActions) || 0);
    this.shelterBuilt = Boolean(data.shelterBuilt);
    this.lastDecision = String(data.lastDecision || 'observar');
  }
}
