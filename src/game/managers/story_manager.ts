import { GameEvents } from "../events/event_bus";
import type { Game, StoryEntryState } from "../game";

type UnlockCondition =
  | { type: "divinity"; value: number }
  | { type: "action"; id: string }
  | { type: "time"; value: number };

export type StoryEntry = {
  id: string;
  title: string;
  content: string;
  unlock?: UnlockCondition;
  unlocked: boolean;
  read: boolean;
};

export class StoryManager {
  private entries: Record<string, StoryEntry> = {};
  private hasUnread = false;
  private game: Game;

  constructor(entries: StoryEntry[], game: Game) {
    entries.forEach((entry) => {
      this.entries[entry.id] = {
        ...entry,
        unlocked: false,
        read: false,
      };
    });

    this.game = game;
    game.events.on(GameEvents.POINTS_GAINED, ({ total }) => {
      this.checkDivinityUnlocks(total);
    });
  }

  // Unlocking Management
  unlock(id: string) {
    const entry = this.entries[id];
    if (!entry || entry.unlocked) return;

    entry.unlocked = true;
    entry.read = false;
    this.hasUnread = true;

    this.game.events.emit(GameEvents.STORY_UNLOCKED, { id });
  }

  private checkDivinityUnlocks(divinity: number) {
    Object.values(this.entries).forEach((entry) => {
      if (entry.unlocked || !entry.unlock) return;

      if (entry.unlock.type === "divinity" && divinity >= entry.unlock.value) {
        this.unlock(entry.id);
      }
    });
  }

  getUnlockedEntries() {
    return Object.values(this.entries).filter((e) => e.unlocked);
  }

  isUnlocked(id: string) {
    return this.entries[id]?.unlocked ?? false;
  }

  // Read Management
  markAllRead() {
    Object.values(this.entries).forEach((entry) => {
      this.markAsRead(entry.id);
    });
    this.hasUnread = false;
  }

  markAsRead(id: string) {
    const entry = this.entries[id];
    if (!entry) return;

    entry.read = true;

    this.hasUnread = Object.values(this.entries).some(
      (entry) => entry.unlocked && !entry.read,
    );
  }

  hasUnreadEntries() {
    return this.hasUnread;
  }

  // Serialization Logic
  serialize(): Record<string, StoryEntryState> {
    return Object.fromEntries(
      Object.entries(this.entries).map(([id, entry]) => [
        id,
        { unlocked: entry.unlocked, read: entry.read },
      ]),
    );
  }

  deserialize(data: Record<string, StoryEntryState>) {
    Object.entries(data).forEach(([id, saved]) => {
      const entry = this.entries[id];
      if (!entry) return;

      entry.unlocked = saved.unlocked === true;
      entry.read = saved.read === true;
    });

    this.hasUnread = Object.values(this.entries).some(
      (e) => e.unlocked && !e.read,
    );
  }
}

export async function loadStoryData(): Promise<StoryEntry[]> {
  const res = await fetch("/data/story.json");
  if (!res.ok) throw new Error(`Failed to load story data: ${res.status}`);

  return (await res.json()) as StoryEntry[];
}
