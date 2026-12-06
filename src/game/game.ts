import { ActionManager } from "./managers/action_manager";
import { StoryManager, type StoryEntry } from "./managers/story_manager";
import { EventBus, GameEvents, type GameEventMap } from "./events/event_bus";
import { CurrencyManager } from "./managers/currency_manager";
import type {
  ActionDurationUpgrade,
  CurrencyCapacityUpgrade,
  UpgradeData,
} from "./upgrades";

export interface SaveGameData {
  version: number;
  divinity: number;
  story: Record<string, StoryEntryState>;
  actionDuration?: number;
  divinityCapacityUpgrades?: number;
}

export interface StoryEntryState {
  unlocked: boolean;
  read: boolean;
}

const DIVINITY_ID = "divinity";
const DEFAULT_ACTION_DURATION = 5000;
const SPEED_UPGRADE_ID = "faster_action";
const CAPACITY_UPGRADE_ID = "greater_divinity";

export class Game {
  private dirty = true;
  readonly actionManager = new ActionManager();
  readonly currencies = new CurrencyManager();
  readonly events = new EventBus<GameEventMap>();
  readonly story: StoryManager;
  actionDuration = DEFAULT_ACTION_DURATION;
  private divinityCapacityUpgrades = 0;
  private readonly speedUpgrade: ActionDurationUpgrade;
  private readonly capacityUpgrade: CurrencyCapacityUpgrade;

  constructor(storyData: StoryEntry[], upgrades: UpgradeData[]) {
    this.speedUpgrade = this.getUpgrade(
      upgrades,
      SPEED_UPGRADE_ID,
      "action_duration",
    );
    this.capacityUpgrade = this.getUpgrade(
      upgrades,
      CAPACITY_UPGRADE_ID,
      "currency_capacity",
    );
    this.story = new StoryManager(storyData, this);
    this.emitDivinityGained(0);
  }

  // update and add
  update(now: number) {
    this.actionManager.update(now);
  }

  // Divinity util
  addDivinity(amount: number) {
    const gained = this.currencies.add(DIVINITY_ID, amount);

    if (gained > 0) {
      this.emitDivinityGained(gained);
      this.markDirty();
    }
  }

  buyFasterAction() {
    if (this.isSpeedUpgradePurchased()) return false;
    if (!this.currencies.spend(DIVINITY_ID, this.speedUpgrade.cost)) {
      return false;
    }

    this.actionDuration = this.speedUpgrade.value;
    this.markDirty();
    return true;
  }

  buyDivinityCapacity() {
    if (!this.isSpeedUpgradePurchased()) return false;
    if (this.divinityCapacityUpgrades >= this.capacityUpgrade.maxPurchases) {
      return false;
    }

    const cost = this.getDivinityCapacityUpgradeCost();
    if (!this.currencies.spend(DIVINITY_ID, cost)) return false;

    this.divinityCapacityUpgrades += 1;
    this.currencies.increaseMax(DIVINITY_ID, this.capacityUpgrade.value);
    this.markDirty();
    return true;
  }

  getDivinityCapacityUpgradeCost() {
    return (
      this.capacityUpgrade.cost +
      this.divinityCapacityUpgrades * this.capacityUpgrade.costIncrease
    );
  }

  getDivinityCapacityUpgradeLevel() {
    return this.divinityCapacityUpgrades;
  }

  isDivinityCapacityMaxed() {
    return this.divinityCapacityUpgrades >= this.capacityUpgrade.maxPurchases;
  }

  isSpeedUpgradePurchased() {
    return this.actionDuration === this.speedUpgrade.value;
  }

  getSpeedUpgradeData() {
    return this.speedUpgrade;
  }

  getCapacityUpgradeData() {
    return this.capacityUpgrade;
  }

  private emitDivinityGained(amount: number) {
    const divinity = this.currencies.get(DIVINITY_ID);
    if (!divinity) throw new Error("Divinity currency is not configured");

    this.events.emit(GameEvents.POINTS_GAINED, {
      amount,
      total: divinity.amount,
    });
  }

  // Dirty Util
  markDirty() {
    this.dirty = true;
  }

  clearDirty() {
    this.dirty = false;
  }

  isDirty() {
    return this.dirty;
  }

  consumeDirty(): boolean {
    if (this.isDirty()) {
      this.dirty = false;
      return true;
    }
    return false;
  }

  // Save Data Management
  load(data: SaveGameData) {
    this.divinityCapacityUpgrades = Math.min(
      data.divinityCapacityUpgrades ?? 0,
      this.capacityUpgrade.maxPurchases,
    );
    this.currencies.setMax(
      DIVINITY_ID,
      5 + this.divinityCapacityUpgrades * this.capacityUpgrade.value,
    );
    this.currencies.setAmount(DIVINITY_ID, data.divinity);
    this.story.deserialize(data.story);
    if (data.actionDuration === this.speedUpgrade.value) {
      this.actionDuration = this.speedUpgrade.value;
    }
    this.emitDivinityGained(0);
    this.markDirty();
  }

  toSaveData(): SaveGameData {
    return {
      version: 1,
      divinity: this.currencies.get(DIVINITY_ID)?.amount ?? 0,
      story: this.story.serialize(),
      actionDuration: this.actionDuration,
      divinityCapacityUpgrades: this.divinityCapacityUpgrades,
    };
  }

  private getUpgrade<T extends UpgradeData["type"]>(
    upgrades: UpgradeData[],
    id: string,
    type: T,
  ): Extract<UpgradeData, { type: T }> {
    const upgrade = upgrades.find((candidate) => candidate.id === id);
    if (!upgrade || upgrade.type !== type) {
      throw new Error(`Required ${type} upgrade ${id} is not configured`);
    }

    return upgrade as Extract<UpgradeData, { type: T }>;
  }
}
