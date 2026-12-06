import { BaseTab } from "./base_tab";
import type { Game } from "../../game/game";

export class StoryTab extends BaseTab {
  private readonly listElement: HTMLElement;
  private readonly titleElement: HTMLElement;
  private readonly textElement: HTMLElement;
  private readonly game: Game;
  private selectedId: string | null = null;

  constructor(game: Game) {
    super("story");

    const listElement = this.root.querySelector<HTMLElement>("#story-list");
    const titleElement = this.root.querySelector<HTMLElement>("#story-title");
    const textElement = this.root.querySelector<HTMLElement>("#story-text");
    if (!listElement || !titleElement || !textElement) {
      throw new Error("Story tab elements not found");
    }

    this.listElement = listElement;
    this.titleElement = titleElement;
    this.textElement = textElement;
    this.game = game;
  }

  init() {
    this.renderList();
  }

  onShow() {
    this.renderList();
  }

  render() {}

  private renderList() {
    const entries = this.game.story
      .getUnlockedEntries()
      .sort((a, b) => b.id.localeCompare(a.id));

    this.listElement.replaceChildren(
      ...entries.map((entry) => {
        const element = document.createElement("div");
        element.className = `
          p-3 mb-2 rounded-lg cursor-pointer
          transition-all duration-150
          bg-neutral-600 hover:bg-neutral-500
          flex justify-between items-center
        `;

        const title = document.createElement("span");
        title.textContent = entry.title;
        element.appendChild(title);

        if (!entry.read) {
          element.classList.add(
            "border-l-4",
            "border-red-500",
            "animate-pulse",
          );
          element.appendChild(this.createStatusDot("text-red-500 ml-2"));
        }

        if (entry.id === this.selectedId) {
          element.classList.remove("bg-neutral-600", "hover:bg-neutral-500");
          element.classList.add(
            "border-l-4",
            "border-neutral-200",
            "bg-neutral-950",
          );
          element.appendChild(this.createStatusDot("text-neutral-200 ml-2"));
        }

        element.addEventListener("click", () => this.selectEntry(entry.id));
        return element;
      }),
    );
  }

  private createStatusDot(className: string) {
    const dot = document.createElement("span");
    dot.className = className;
    dot.textContent = "\u25cf";
    return dot;
  }

  private selectEntry(id: string) {
    const entry = this.game.story
      .getUnlockedEntries()
      .find((candidate) => candidate.id === id);
    if (!entry) return;

    this.selectedId = id;
    this.titleElement.textContent = entry.title;
    this.textElement.textContent = entry.content;
    this.game.story.markAsRead(id);
    this.renderList();
  }
}
