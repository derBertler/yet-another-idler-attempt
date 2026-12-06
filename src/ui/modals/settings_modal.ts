import { BaseModal } from "./base_modal";
import type { Game } from "../../game/game";
import type { SaveManager } from "../../game/managers/save_manager";
import { isNotation, type Settings } from "../../game/settings";

export class SettingsModal extends BaseModal {
  private notationSelect!: HTMLSelectElement;
  private readonly game: Game;
  private readonly saveManager: SaveManager;
  private readonly settings: Settings;

  constructor(game: Game, saveManager: SaveManager, settings: Settings) {
    super("settings-modal");
    this.game = game;
    this.saveManager = saveManager;
    this.settings = settings;
  }

  protected onInit() {
    const notationSelect =
      this.root.querySelector<HTMLSelectElement>("#notation-select");
    if (!notationSelect) throw new Error("Notation select not found");
    this.notationSelect = notationSelect;

    this.root.querySelector("#delete-save")?.addEventListener("click", () => {
      this.saveManager.clear();
      window.location.reload();
    });

    this.root.querySelector("#manual-save")?.addEventListener("click", () => {
      this.saveManager.save(this.game.toSaveData());
    });

    this.root.querySelector("#export-save")?.addEventListener("click", () => {
      this.exportSave();
    });

    const importInput =
      this.root.querySelector<HTMLInputElement>("#import-file");
    this.root.querySelector("#import-save")?.addEventListener("click", () => {
      importInput?.click();
    });
    importInput?.addEventListener("change", async () => {
      const file = importInput.files?.[0];
      if (!file) return;

      if (this.saveManager.import(await file.text())) {
        window.location.reload();
      } else {
        window.alert("That file is not a valid YAIA save.");
      }
    });

    this.notationSelect.addEventListener("change", () => {
      if (isNotation(this.notationSelect.value)) {
        this.settings.setNotation(this.notationSelect.value);
      }
    });
  }

  protected onOpen() {
    this.notationSelect.value = this.settings.getNotation();
  }

  private exportSave() {
    const contents = JSON.stringify(this.game.toSaveData(), null, 2);
    const url = URL.createObjectURL(
      new Blob([contents], { type: "application/json" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "yaia-save.json";
    link.click();
    URL.revokeObjectURL(url);
  }
}
