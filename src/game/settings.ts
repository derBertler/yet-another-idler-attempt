export type Notation = "short" | "scientific" | "engineering";

interface SettingsData {
  notation: Notation;
}

const STORAGE_KEY = "yaia-settings";
const DEFAULT_SETTINGS: SettingsData = { notation: "short" };

export function isNotation(value: string): value is Notation {
  return ["short", "scientific", "engineering"].includes(value);
}

export class Settings {
  private data: SettingsData;

  constructor() {
    this.data = this.load();
  }

  private load(): SettingsData {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };

    try {
      const parsed = JSON.parse(raw) as Partial<SettingsData>;
      return parsed.notation && isNotation(parsed.notation)
        ? { notation: parsed.notation }
        : { ...DEFAULT_SETTINGS };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
  }

  getNotation(): Notation {
    return this.data.notation;
  }

  setNotation(notation: Notation) {
    this.data.notation = notation;
    this.save();
  }
}
