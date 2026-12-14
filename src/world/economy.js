export const ECONOMY_SCHEMA_VERSION = 1;

export const SHOP_CATALOG = Object.freeze({
  meal: { label: 'Refeição', buyPrice: 18, sellPrice: 0 },
  seeds: { label: 'Sementes', buyPrice: 12, sellPrice: 0 },
  wood: { label: 'Madeira', buyPrice: 10, sellPrice: 0 },
  stone: { label: 'Pedra', buyPrice: 12, sellPrice: 0 },
  crop: { label: 'Colheita', buyPrice: 0, sellPrice: 24 },
});

const EMPTY_INVENTORY = Object.freeze({
  meal: 0,
  seeds: 0,
  wood: 0,
  stone: 0,
  crop: 0,
});

export class EconomyStore {
  constructor(initialState = null) {
    this.schemaVersion = ECONOMY_SCHEMA_VERSION;
    this.money = 120;
    this.inventory = { ...EMPTY_INVENTORY };
    this.transactions = [];
    if (initialState) this.importState(initialState);
  }

  reset() {
    this.money = 120;
    this.inventory = { ...EMPTY_INVENTORY };
    this.transactions = [];
  }

  getQuantity(item) {
    return Math.max(0, Number(this.inventory[item]) || 0);
  }

  canAfford(amount) {
    return Number.isFinite(amount) && amount >= 0 && this.money >= amount;
  }

  buy(item, quantity = 1) {
    const product = SHOP_CATALOG[item];
    const qty = Math.floor(Number(quantity));
    if (!product || product.buyPrice <= 0) return { ok: false, reason: 'Item não disponível para compra.' };
    if (!Number.isInteger(qty) || qty < 1 || qty > 50) return { ok: false, reason: 'Quantidade inválida.' };

    const total = product.buyPrice * qty;
    if (!this.canAfford(total)) return { ok: false, reason: 'Dinheiro insuficiente.', required: total, balance: this.money };

    this.money = Number((this.money - total).toFixed(2));
    this.inventory[item] = this.getQuantity(item) + qty;
    this._record({ type: 'buy', item, quantity: qty, total, reason: 'compra na loja' });
    return { ok: true, item, quantity: qty, total, balance: this.money };
  }

  sell(item, quantity = 1) {
    const product = SHOP_CATALOG[item];
    const qty = Math.floor(Number(quantity));
    if (!product || product.sellPrice <= 0) return { ok: false, reason: 'Item não pode ser vendido.' };
    if (!Number.isInteger(qty) || qty < 1 || qty > this.getQuantity(item)) {
      return { ok: false, reason: 'Quantidade indisponível.' };
    }

    const total = product.sellPrice * qty;
    this.inventory[item] -= qty;
    this.money = Number((this.money + total).toFixed(2));
    this._record({ type: 'sell', item, quantity: qty, total, reason: 'venda na loja' });
    return { ok: true, item, quantity: qty, total, balance: this.money };
  }

  add(item, quantity = 1) {
    const qty = Math.floor(Number(quantity));
    if (!Object.hasOwn(this.inventory, item) || !Number.isInteger(qty) || qty < 1 || qty > 1_000_000) return false;
    this.inventory[item] = this.getQuantity(item) + qty;
    this._record({ type: 'add', item, quantity: qty, total: 0, reason: 'entrada de recurso' });
    return true;
  }

  consume(item, quantity = 1) {
    const qty = Math.floor(Number(quantity));
    if (!Object.hasOwn(this.inventory, item) || !Number.isInteger(qty) || qty < 1 || this.getQuantity(item) < qty) {
      return false;
    }
    this.inventory[item] -= qty;
    this._record({ type: 'consume', item, quantity: qty, total: 0, reason: 'consumo' });
    return true;
  }

  earn(amount, reason = 'trabalho') {
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0 || value > 100000) return false;
    this.money = Number((this.money + value).toFixed(2));
    this._record({ type: 'earn', item: null, quantity: 0, total: value, reason: String(reason).slice(0, 120) });
    return true;
  }

  _record(transaction) {
    this.transactions.unshift({ at: new Date().toISOString(), ...transaction });
    if (this.transactions.length > 50) this.transactions.length = 50;
  }

  exportState() {
    return {
      schemaVersion: this.schemaVersion,
      money: this.money,
      inventory: { ...this.inventory },
      transactions: this.transactions.slice(0, 50),
    };
  }

  importState(data) {
    if (!data || data.schemaVersion !== ECONOMY_SCHEMA_VERSION || !data.inventory) {
      throw new Error('Estado econômico inválido ou incompatível.');
    }
    const money = Number(data.money);
    if (!Number.isFinite(money) || money < 0 || money > 1_000_000_000) {
      throw new Error('Saldo inválido.');
    }
    this.money = Number(money.toFixed(2));
    this.inventory = { ...EMPTY_INVENTORY };
    for (const item of Object.keys(EMPTY_INVENTORY)) {
      const qty = Number(data.inventory[item] ?? 0);
      if (!Number.isInteger(qty) || qty < 0 || qty > 1_000_000) {
        throw new Error(`Estoque inválido: ${item}.`);
      }
      this.inventory[item] = qty;
    }
    this.transactions = Array.isArray(data.transactions) ? data.transactions.slice(0, 50) : [];
  }
}
