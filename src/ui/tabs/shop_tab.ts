import { BaseTab } from "./base_tab";
import type { Game } from "../../game/game";

export class ShopTab extends BaseTab {
  private readonly game: Game;
  private buyButton!: HTMLButtonElement;
  private upgradeElement!: HTMLElement;
  private capacityBuyButton!: HTMLButtonElement;
  private capacityUpgradeElement!: HTMLElement;
  private capacityLevelElement!: HTMLElement;

  constructor(game: Game) {
    super("shop");
    this.game = game;
  }

  init() {
    const buyButton = this.root.querySelector<HTMLButtonElement>("#buy-speed");
    const upgradeElement =
      this.root.querySelector<HTMLElement>("#speed-upgrade");
    const capacityBuyButton = this.root.querySelector<HTMLButtonElement>(
      "#buy-divinity-capacity",
    );
    const capacityUpgradeElement = this.root.querySelector<HTMLElement>(
      "#divinity-capacity-upgrade",
    );
    const capacityLevelElement = this.root.querySelector<HTMLElement>(
      "#divinity-capacity-level",
    );
    if (
      !buyButton ||
      !upgradeElement ||
      !capacityBuyButton ||
      !capacityUpgradeElement ||
      !capacityLevelElement
    ) {
      throw new Error("Shop upgrade elements not found");
    }
    this.buyButton = buyButton;
    this.upgradeElement = upgradeElement;
    this.capacityBuyButton = capacityBuyButton;
    this.capacityUpgradeElement = capacityUpgradeElement;
    this.capacityLevelElement = capacityLevelElement;

    this.populateUpgradeCard(
      this.upgradeElement,
      this.game.getSpeedUpgradeData(),
    );
    this.populateUpgradeCard(
      this.capacityUpgradeElement,
      this.game.getCapacityUpgradeData(),
    );

    this.buyButton.addEventListener("click", () => {
      this.game.buyFasterAction();
      this.updateShopUI();
    });
    this.capacityBuyButton.addEventListener("click", () => {
      this.game.buyDivinityCapacity();
      this.updateShopUI();
    });

    this.updateShopUI();
  }

  updateShopUI() {
    const divinity = this.game.currencies.get("divinity");
    const speedUpgrade = this.game.getSpeedUpgradeData();
    const capacityUpgrade = this.game.getCapacityUpgradeData();
    const purchased = this.game.isSpeedUpgradePurchased();
    const capacityCost = this.game.getDivinityCapacityUpgradeCost();
    const capacityAvailable = purchased && !this.game.isDivinityCapacityMaxed();

    this.upgradeElement.classList.toggle("hidden", purchased);
    this.buyButton.disabled = !divinity || divinity.amount < speedUpgrade.cost;
    this.buyButton.textContent = `Buy (${speedUpgrade.cost} Divinity)`;
    this.capacityUpgradeElement.classList.toggle("hidden", !capacityAvailable);
    this.capacityBuyButton.disabled =
      !divinity || divinity.amount < capacityCost;
    this.capacityBuyButton.textContent = `Buy (${capacityCost} Divinity)`;
    this.capacityLevelElement.textContent = `${this.game.getDivinityCapacityUpgradeLevel()}/${capacityUpgrade.maxPurchases}`;
  }

  render() {
    this.updateShopUI();
  }

  private populateUpgradeCard(
    element: HTMLElement,
    upgrade: { name: string; description: string },
  ) {
    const name = element.querySelector<HTMLElement>("[data-upgrade-name]");
    const description = element.querySelector<HTMLElement>(
      "[data-upgrade-description]",
    );
    if (!name || !description)
      throw new Error("Upgrade card content not found");

    name.textContent = upgrade.name;
    description.textContent = upgrade.description;
  }
}
