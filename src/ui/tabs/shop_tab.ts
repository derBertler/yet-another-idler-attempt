import type { UpgradeData } from "../../game/upgrades";
import { BaseTab } from "./base_tab";
import type { Game } from "../../game/game";

export class ShopTab extends BaseTab {
  private readonly game: Game;
  private upgradeRenderers: (() => void)[] = [];

  constructor(game: Game) {
    super("shop");
    this.game = game;
  }

  init() {
    for (const upgrade of this.game.upgrades.values())
      this.addUpgradeCard(upgrade);
    this.updateShopUI();
  }

  updateShopUI() {
    for (const render of this.upgradeRenderers) render();
  }

  private addUpgradeCard(upgrade: UpgradeData) {
    const id = upgrade.id;
    const template =
      this.root.querySelector<HTMLTemplateElement>("#upgrade-card")!;
    const card = template.content.firstElementChild!.cloneNode(
      true,
    ) as HTMLElement;
    const button = card.querySelector("button")!;
    const counter = card.querySelector<HTMLElement>("[data-level]")!;
    card.id = id + "-upgrade";
    button.id = "buy-" + id;
    counter.id = id + "-level";
    this.populateUpgradeCard(card, upgrade);
    this.root.append(card);
    button.addEventListener("click", () => {
      this.game.buyUpgrade(id);
      this.updateShopUI();
    });
    this.upgradeRenderers.push(() => {
      const { level, cost, currencyId, visible, affordable } =
        this.game.getUpgradeState(upgrade);
      card.classList.toggle("hidden", !visible);
      button.disabled = !affordable;
      const label = currencyId.charAt(0).toUpperCase() + currencyId.slice(1);
      button.textContent = "Buy (" + cost + " " + label + ")";
      counter.textContent = level + "/" + upgrade.maxPurchases;
    });
  }

  render() {
    this.updateShopUI();
  }

  private populateUpgradeCard(element: HTMLElement, upgrade: UpgradeData) {
    const name = element.querySelector<HTMLElement>("[data-upgrade-name]");
    const description = element.querySelector<HTMLElement>(
      "[data-upgrade-description]",
    );
    const flavour = element.querySelector<HTMLElement>(
      "[data-upgrade-flavour]",
    );
    if (!name || !description || !flavour)
      throw new Error("Upgrade card content not found");

    name.textContent = upgrade.name;
    description.textContent = upgrade.description;
    flavour.textContent = upgrade.flavourText;
  }
}
