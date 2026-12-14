export const BLOCK_MATERIALS = {
  wood: { label: 'Madeira', color: 0x8b5a2b },
  stone: { label: 'Pedra', color: 0x7c8288 },
  brick: { label: 'Tijolo', color: 0x9b4736 },
  dirt: { label: 'Terra', color: 0x6b4c31 },
  glass: { label: 'Vidro', color: 0xbfdbfe, transparent: true },
};

export class WorldGridManager {
  constructor() {
    this.schemaVersion = 1;
    this.farmOriginX = 2;
    this.farmOriginZ = -5;
    this.farmCols = 0;
    this.farmRows = 0;
    this.plots = new Map();
    this.blocks = new Map();
    this.initDefaultFarm();
  }

  plotKey(gx, gz) {
    return `${gx},${gz}`;
  }

  blockKey(gx, gy, gz) {
    return `${gx},${gy},${gz}`;
  }

  initDefaultFarm() {
    // O terreno começa vazio. A primeira área de cultivo só nasce após uma decisão do habitante.
    this.farmCols = 0;
    this.farmRows = 0;
    this.plots.clear();
  }

  createStarterFarm(cols = 2, rows = 2) {
    if (this.plots.size > 0) return { cols: this.farmCols, rows: this.farmRows, total: this.plots.size };
    const safeCols = Math.max(1, Math.min(8, Math.floor(Number(cols) || 2)));
    const safeRows = Math.max(1, Math.min(8, Math.floor(Number(rows) || 2)));
    this.farmCols = safeCols;
    this.farmRows = safeRows;
    for (let c = 0; c < safeCols; c++) {
      for (let r = 0; r < safeRows; r++) {
        const gx = this.farmOriginX + c;
        const gz = this.farmOriginZ + r;
        this.plots.set(this.plotKey(gx, gz), {
          gx,
          gz,
          tilled: true,
          watered: false,
          plantType: null,
          growth: 0,
        });
      }
    }
    return { cols: this.farmCols, rows: this.farmRows, total: this.plots.size };
  }

  expandFarm(direction = 'east') {
    if (this.farmCols === 0 || this.farmRows === 0) return this.createStarterFarm();
    if (direction === 'east') {
      const gx = this.farmOriginX + this.farmCols;
      for (let r = 0; r < this.farmRows; r++) {
        const gz = this.farmOriginZ + r;
        const key = this.plotKey(gx, gz);
        if (!this.plots.has(key)) {
          this.plots.set(key, { gx, gz, tilled: true, watered: false, plantType: null, growth: 0 });
        }
      }
      this.farmCols += 1;
    } else if (direction === 'south') {
      const gz = this.farmOriginZ + this.farmRows;
      for (let c = 0; c < this.farmCols; c++) {
        const gx = this.farmOriginX + c;
        const key = this.plotKey(gx, gz);
        if (!this.plots.has(key)) {
          this.plots.set(key, { gx, gz, tilled: true, watered: false, plantType: null, growth: 0 });
        }
      }
      this.farmRows += 1;
    } else if (direction === 'north') {
      this.farmOriginZ -= 1;
      const gz = this.farmOriginZ;
      for (let c = 0; c < this.farmCols; c++) {
        const gx = this.farmOriginX + c;
        const key = this.plotKey(gx, gz);
        if (!this.plots.has(key)) {
          this.plots.set(key, { gx, gz, tilled: true, watered: false, plantType: null, growth: 0 });
        }
      }
      this.farmRows += 1;
    }
    return { cols: this.farmCols, rows: this.farmRows, total: this.plots.size };
  }

  waterPlot(gx, gz) {
    const plot = this.plots.get(this.plotKey(gx, gz));
    if (!plot) return false;
    plot.watered = true;
    return true;
  }

  plantAt(gx, gz, plantType = 'crop') {
    const plot = this.plots.get(this.plotKey(gx, gz));
    if (!plot) return false;
    plot.plantType = plantType;
    plot.growth = Math.max(plot.growth, 0.25);
    return true;
  }

  harvestAt(gx, gz) {
    const plot = this.plots.get(this.plotKey(gx, gz));
    if (!plot || !plot.plantType || plot.growth < 1) return false;
    const harvested = { gx: plot.gx, gz: plot.gz, plantType: plot.plantType };
    plot.plantType = null;
    plot.growth = 0;
    plot.watered = false;
    return harvested;
  }

  stepGrowth(dt) {
    const safeDt = Math.min(Math.max(dt, 0), 0.05);
    let changed = false;
    for (const plot of this.plots.values()) {
      if (plot.plantType && plot.growth < 1) {
        const rate = plot.watered ? 0.14 : 0.04;
        plot.growth = Math.min(1, plot.growth + safeDt * rate);
        changed = true;
      }
    }
    return changed;
  }

  isReservedArea(gx, gz) {
    if (Math.hypot(gx + 0.5 - 0.5, gz + 0.5 - 8.5) < 1.6) return true;
    if (gx >= 6 && gx <= 10 && gz >= -2 && gz <= 2) return true;
    return false;
  }

  placeBlock(gx, gy, gz, materialId = 'wood') {
    if (gy < 0 || gy > 12) return { ok: false, reason: 'Altura fora do limite' };
    if (!BLOCK_MATERIALS[materialId]) return { ok: false, reason: 'Material inválido' };
    if (this.isReservedArea(gx, gz)) return { ok: false, reason: 'Área reservada (casa ou poço)' };
    const key = this.blockKey(gx, gy, gz);
    if (this.blocks.has(key)) return { ok: false, reason: 'Posição já ocupada' };
    const block = { gx, gy, gz, materialId };
    this.blocks.set(key, block);
    return { ok: true, block };
  }

  removeBlock(gx, gy, gz) {
    return this.blocks.delete(this.blockKey(gx, gy, gz));
  }

  exportState() {
    return {
      schemaVersion: this.schemaVersion,
      farmOriginX: this.farmOriginX,
      farmOriginZ: this.farmOriginZ,
      farmCols: this.farmCols,
      farmRows: this.farmRows,
      plots: Array.from(this.plots.values()),
      blocks: Array.from(this.blocks.values()),
    };
  }

  importState(data) {
    if (!data || typeof data !== 'object' || data.schemaVersion !== 1) {
      throw new Error('Arquivo de backup inválido ou versão incompatível.');
    }
    if (!Array.isArray(data.plots) || !Array.isArray(data.blocks)) {
      throw new Error('Estrutura de lotes ou blocos ausente no backup.');
    }
    this.farmOriginX = Number(data.farmOriginX ?? 2);
    this.farmOriginZ = Number(data.farmOriginZ ?? -5);
    this.farmCols = Math.max(0, Number(data.farmCols ?? 0));
    this.farmRows = Math.max(0, Number(data.farmRows ?? 0));

    this.plots.clear();
    for (const p of data.plots) {
      if (typeof p.gx === 'number' && typeof p.gz === 'number') {
        this.plots.set(this.plotKey(p.gx, p.gz), {
          gx: p.gx,
          gz: p.gz,
          tilled: Boolean(p.tilled),
          watered: Boolean(p.watered),
          plantType: p.plantType === 'crop' || p.plantType === 'tree' ? p.plantType : null,
          growth: Math.max(0, Math.min(1, Number(p.growth || 0))),
        });
      }
    }

    this.blocks.clear();
    for (const b of data.blocks) {
      if (typeof b.gx === 'number' && typeof b.gy === 'number' && typeof b.gz === 'number' && BLOCK_MATERIALS[b.materialId]) {
        this.blocks.set(this.blockKey(b.gx, b.gy, b.gz), {
          gx: b.gx,
          gy: b.gy,
          gz: b.gz,
          materialId: b.materialId,
        });
      }
    }
  }
}
