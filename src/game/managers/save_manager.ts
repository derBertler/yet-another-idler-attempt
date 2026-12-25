import type { SaveGameData } from "../game";

const STORAGE_KEY = "yaia-save";
const CURRENT_VERSION = 1;

export class SaveManager {
  save(data: SaveGameData) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }

  load(): SaveGameData | null {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;

    return this.parse(raw);
  }

  import(serializedData: string) {
    const data = this.parse(serializedData);
    if (!data) return false;

    this.save(data);
    return true;
  }

  clear() {
    localStorage.removeItem(STORAGE_KEY);
  }

  private parse(raw: string): SaveGameData | null {
    try {
      const parsed = JSON.parse(raw) as Partial<SaveGameData>;

      // Version check for future migrations
      if (parsed.version !== CURRENT_VERSION) {
        console.warn("Save version mismatch. Resetting save.");
        return null;
      }

      if (
        typeof parsed.divinity !== "number" ||
        !Number.isFinite(parsed.divinity) ||
        !parsed.story ||
        typeof parsed.story !== "object" ||
        Array.isArray(parsed.story)
      ) {
        console.warn("Save data is invalid. Resetting save.");
        return null;
      }

      const hasInvalidStoryEntry = Object.values(parsed.story).some(
        (entry) =>
          !entry ||
          typeof entry !== "object" ||
          !("unlocked" in entry) ||
          typeof entry.unlocked !== "boolean" ||
          !("read" in entry) ||
          typeof entry.read !== "boolean",
      );
      if (hasInvalidStoryEntry) {
        console.warn("Save contains invalid story data. Resetting save.");
        return null;
      }

      if (
        parsed.actionDuration !== undefined &&
        (!Number.isFinite(parsed.actionDuration) || parsed.actionDuration <= 0)
      ) {
        console.warn(
          "Save contains an invalid action duration. Resetting save.",
        );
        return null;
      }

      if (
        parsed.upgradeLevels !== undefined &&
        (!parsed.upgradeLevels ||
          typeof parsed.upgradeLevels !== "object" ||
          Array.isArray(parsed.upgradeLevels) ||
          Object.values(parsed.upgradeLevels).some(
            (level) => !Number.isInteger(level) || level < 0,
          ))
      )
        return null;

      if (
        [
          parsed.divinityCapacityUpgrades,
          parsed.godCoreLevel,
          parsed.speedUpgradeLevel,
        ].some(
          (level) =>
            level !== undefined && (!Number.isInteger(level) || level < 0),
        )
      ) {
        console.warn("Save contains an invalid upgrade level.");
        return null;
      }

      return parsed as SaveGameData;
    } catch {
      console.warn("Failed to parse save. Resetting.");
      return null;
    }
  }
}
