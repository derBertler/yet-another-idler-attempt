import { UIComponent } from "./ui_component";
import { Action } from "../../game/actions/action";
import type { Game } from "../../game/game";
import { bindTooltipPositioning } from "./tooltip";

export class ActionButton extends UIComponent {
  private button: HTMLButtonElement;
  private progressBar: HTMLElement;
  private tooltip: HTMLElement | null;
  private game: Game;

  private currentAction: Action | null = null;
  private createAction: () => Action;
  private getTooltipText?: () => string;

  constructor(
    root: HTMLElement,
    game: Game,
    createAction: () => Action,
    getTooltipText?: () => string,
  ) {
    super(root);

    this.game = game;
    this.createAction = createAction;
    this.getTooltipText = getTooltipText;
    this.button = root as HTMLButtonElement;
    this.progressBar = root.querySelector(".progress-bar")!;
    this.tooltip =
      root.parentElement?.querySelector("[data-action-tooltip]") ?? null;
  }

  init() {
    this.updateTooltip();
    const tooltipContainer =
      this.tooltip?.closest<HTMLElement>('[role="tooltip"]');
    if (tooltipContainer) {
      bindTooltipPositioning(this.button, tooltipContainer);
    }

    this.button.addEventListener("click", () => {
      if (this.currentAction?.isActive()) return;

      const action = this.createAction();
      this.currentAction = action;

      this.game.actionManager.add(action, performance.now());

      this.button.disabled = true;
    });
  }

  render(_now: number) {
    this.updateTooltip();
    if (!this.currentAction) return;

    const progress = this.currentAction.getProgress();

    this.progressBar.style.width = `${progress * 100}%`;

    if (!this.currentAction.isActive()) {
      this.button.disabled = false;
      this.progressBar.style.width = "0%";
      this.currentAction = null;
    }
  }

  private updateTooltip() {
    if (this.tooltip && this.getTooltipText) {
      this.tooltip.textContent = this.getTooltipText();
    }
  }
}
