export const WELL_STATES = {
  IDLE_TOP: 'IDLE_TOP',
  LOWERING: 'LOWERING',
  FILLING: 'FILLING',
  RAISING: 'RAISING',
  READY_TO_COLLECT: 'READY_TO_COLLECT',
};

export class WellStateMachine {
  constructor(initialWater = 0) {
    this.state = WELL_STATES.IDLE_TOP;
    this.bucketProgress = 0; // 0 = topo, 1 = fundo na água
    this.fillLevel = 0;      // 0 = vazio, 1 = cheio
    this.waterLiters = initialWater;
    this.splashIntensity = 0;
  }

  reset() {
    this.state = WELL_STATES.IDLE_TOP;
    this.bucketProgress = 0;
    this.fillLevel = 0;
    this.waterLiters = 0;
    this.splashIntensity = 0;
  }

  trigger() {
    if (this.state === WELL_STATES.IDLE_TOP) {
      this.state = WELL_STATES.LOWERING;
      return { action: 'lowering' };
    }
    if (this.state === WELL_STATES.READY_TO_COLLECT) {
      this.waterLiters += 10;
      this.fillLevel = 0;
      this.state = WELL_STATES.IDLE_TOP;
      return { action: 'collected', addedLiters: 10, totalLiters: this.waterLiters };
    }
    return { action: 'busy', state: this.state };
  }

  consumeWater(liters = 2) {
    if (this.waterLiters < liters) return false;
    this.waterLiters -= liters;
    return true;
  }

  step(dt) {
    const safeDt = Math.min(Math.max(dt, 0), 0.05);
    this.splashIntensity = Math.max(0, this.splashIntensity - safeDt * 0.9);

    if (this.state === WELL_STATES.LOWERING) {
      this.bucketProgress += safeDt * 0.55;
      if (this.bucketProgress >= 1) {
        this.bucketProgress = 1;
        this.state = WELL_STATES.FILLING;
        this.splashIntensity = 1.0;
      }
    } else if (this.state === WELL_STATES.FILLING) {
      this.fillLevel += safeDt * 0.85;
      this.splashIntensity = Math.max(this.splashIntensity, 0.45);
      if (this.fillLevel >= 1) {
        this.fillLevel = 1;
        this.state = WELL_STATES.RAISING;
      }
    } else if (this.state === WELL_STATES.RAISING) {
      this.bucketProgress -= safeDt * 0.5;
      if (this.bucketProgress <= 0) {
        this.bucketProgress = 0;
        this.state = WELL_STATES.READY_TO_COLLECT;
      }
    }
  }
}
