export const UpgradeType = {
  ActionDurationDecrease: "action_duration_decrease",
  CurrencyCapacity: "currency_capacity",
} as const;

export type UpgradeType = (typeof UpgradeType)[keyof typeof UpgradeType];

interface BaseUpgrade {
  id: string;
  name: string;
  description: string;
  flavourText: string;
  cost: number;
  costCurrencyId?: string;
  costIncrease?: number;
  requires?: string;
  value: number;
  maxPurchases: number;
}

export interface ActionDurationDecreaseUpgrade extends BaseUpgrade {
  type: typeof UpgradeType.ActionDurationDecrease;
  actionId: string;
}

export interface CurrencyCapacityUpgrade extends BaseUpgrade {
  type: typeof UpgradeType.CurrencyCapacity;
  currencyId: string;
}

export type UpgradeData =
  | ActionDurationDecreaseUpgrade
  | CurrencyCapacityUpgrade;

export async function loadUpgradeData(): Promise<UpgradeData[]> {
  const response = await fetch("/data/upgrades.json");
  if (!response.ok) {
    throw new Error(`Failed to load upgrade data: ${response.status}`);
  }

  const upgrades = (await response.json()) as UpgradeData[];
  const knownTypes = Object.values(UpgradeType);
  for (const upgrade of upgrades) {
    if (!knownTypes.includes(upgrade.type)) {
      throw new Error(
        `Unknown upgrade type "${upgrade.type}" for "${upgrade.id}"`,
      );
    }
  }
  return upgrades;
}
