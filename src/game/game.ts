import { ActionManager } from "./managers/action_manager";
import { StoryManager, type StoryEntry } from "./managers/story_manager";
import { EventBus, GameEvents, type GameEventMap } from "./events/event_bus";
import { CurrencyManager } from "./managers/currency_manager";
import { UpgradeType, type UpgradeData } from "./upgrades";

export interface SaveGameData {
  version: number;
  divinity: number;
  story: Record<string, StoryEntryState>;
  upgradeLevels?: Record<string, number>;
  actionDuration?: number; // Legacy saves
  speedUpgradeLevel?: number;
  godCoreLevel?: number;
  divinityCapacityUpgrades?: number;
}

export interface StoryEntryState {
  unlocked: boolean;
  read: boolean;
}

const DIVINITY_ID = "divinity";
const DEFAULT_ACTION_DURATION = 5000;
// Preserve Greater Divinity bonuses from older saves.
const LEGACY_CAPACITY_PER_LEVEL = 5;
const LEGACY_CAPACITY_LIMIT = 4;

export class Game {
  readonly upgrades = new Map<string, UpgradeData>();
  private levels = new Map<string, number>();
  private dirty = true;
  readonly actionManager = new ActionManager();
  readonly currencies = new CurrencyManager();
  readonly events = new EventBus<GameEventMap>();
  readonly story: StoryManager;
  private divinityCapacityUpgrades = 0;

  constructor(storyData: StoryEntry[], upgrades: UpgradeData[]) {
    for (const upgrade of upgrades) {
      if (!upgrade.id || this.upgrades.has(upgrade.id))
        throw new Error("Missing or duplicate upgrade ID: " + upgrade.id);
      this.upgrades.set(upgrade.id, upgrade);
    }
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

  getUpgradeState(upgrade: UpgradeData) {
    const level = this.levels.get(upgrade.id) ?? 0;
    const cost = upgrade.cost + level * (upgrade.costIncrease ?? 0);
    const currencyId = upgrade.costCurrencyId ?? DIVINITY_ID;
    const currency = this.currencies.get(currencyId);
    const unlocked =
      !upgrade.requires || (this.levels.get(upgrade.requires) ?? 0) > 0;
    const visible = unlocked && level < upgrade.maxPurchases;
    const targetAvailable =
      upgrade.type === UpgradeType.ActionDurationDecrease ||
      (upgrade.type === UpgradeType.CurrencyCapacity &&
        this.currencies.get(upgrade.currencyId)?.unlocked);
    const affordable =
      visible &&
      targetAvailable &&
      currency?.unlocked &&
      currency.amount >= cost;
    return { level, cost, currencyId, visible, affordable };
  }

  buyUpgrade(id: string) {
    const upgrade = this.upgrades.get(id);
    if (!upgrade) return false;
    const { level, cost, currencyId, affordable } =
      this.getUpgradeState(upgrade);
    if (!affordable || !this.currencies.spend(currencyId, cost)) return false;
    this.levels.set(id, level + 1);
    if (upgrade.type === UpgradeType.CurrencyCapacity) {
      this.currencies.increaseMax(upgrade.currencyId, upgrade.value);
    }
    this.markDirty();
    return true;
  }

  getActionDuration(actionId: string, baseDuration = DEFAULT_ACTION_DURATION) {
    let duration = baseDuration;
    for (const upgrade of this.upgrades.values()) {
      if (
        upgrade.type === UpgradeType.ActionDurationDecrease &&
        upgrade.actionId === actionId
      ) {
        duration -= (this.levels.get(upgrade.id) ?? 0) * upgrade.value;
      }
    }
    return Math.max(1, duration);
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
    const saved = new Map(
      Object.entries(
        data.upgradeLevels ?? {
          faster_action:
            data.speedUpgradeLevel ?? (data.actionDuration === 4000 ? 1 : 0),
          god_core: data.godCoreLevel ?? 0,
        },
      ),
    );
    const legacyLevel = Math.min(
      data.divinityCapacityUpgrades ?? 0,
      LEGACY_CAPACITY_LIMIT,
    );
    // Apply net changes so loading the same save twice never stacks capacity.
    const changes = new Map([
      [
        DIVINITY_ID,
        (legacyLevel - this.divinityCapacityUpgrades) *
          LEGACY_CAPACITY_PER_LEVEL,
      ],
    ]);
    this.divinityCapacityUpgrades = legacyLevel;
    for (const upgrade of this.upgrades.values()) {
      const level = Math.min(saved.get(upgrade.id) ?? 0, upgrade.maxPurchases);
      const previous = this.levels.get(upgrade.id) ?? 0;
      this.levels.set(upgrade.id, level);
      if (upgrade.type === UpgradeType.CurrencyCapacity) {
        const id = upgrade.currencyId;
        changes.set(
          id,
          (changes.get(id) ?? 0) + (level - previous) * upgrade.value,
        );
      }
    }
    for (const [id, change] of changes) {
      const currency = this.currencies.get(id);
      if (currency) this.currencies.setMax(id, currency.max + change);
    }
    this.currencies.setAmount(DIVINITY_ID, data.divinity);
    this.story.deserialize(data.story);
    this.emitDivinityGained(0);
    this.markDirty();
  }

  toSaveData(): SaveGameData {
    return {
      version: 1,
      upgradeLevels: Object.fromEntries(this.levels),
      divinity: this.currencies.get(DIVINITY_ID)?.amount ?? 0,
      story: this.story.serialize(),
      divinityCapacityUpgrades: this.divinityCapacityUpgrades,
    };
  }
}
