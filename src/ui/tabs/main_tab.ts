import { BaseTab } from "./base_tab";
import { Action } from "../../game/actions/action";
import { Game } from "../../game/game";
import { ActionButton } from "../elements/action_button";
import type { UIComponent } from "../elements/ui_component";

const GATHER_DIVINITY_ID = "gather_divinity";

export class MainTab extends BaseTab {
  private components: UIComponent[] = [];
  private game: Game;
  private actionFlavourText: string;

  constructor(game: Game, actionFlavourText: string) {
    super("main");
    this.game = game;
    this.actionFlavourText = actionFlavourText;
  }

  init() {
    const root = this.root.querySelector<HTMLElement>("#manual-click");
    if (!root) throw new Error("Manual action button not found");

    const manualButton = new ActionButton(
      root,
      this.game,
      () =>
        new Action(
          this.game.getActionDuration(GATHER_DIVINITY_ID),
          () => this.game.addDivinity(1),
          GATHER_DIVINITY_ID,
        ),
      () => {
        const seconds = this.game.getActionDuration(GATHER_DIVINITY_ID) / 1000;
        return `${this.actionFlavourText}\n\nYield: 1 divinity\nDuration: ${seconds} ${seconds === 1 ? "second" : "seconds"}`;
      },
    );
    manualButton.init();
    this.components.push(manualButton);
  }

  render(time: number) {
    this.components.forEach((c) => c.render(time));
  }
}
