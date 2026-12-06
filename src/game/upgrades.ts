interface BaseUpgrade {
  id: string;
  name: string;
  description: string;
  cost: number;
  value: number;
  maxPurchases: number;
}

export interface ActionDurationUpgrade extends BaseUpgrade {
  type: "action_duration";
}

export interface CurrencyCapacityUpgrade extends BaseUpgrade {
  type: "currency_capacity";
  currencyId: string;
  costIncrease: number;
  requires: string;
}

export type UpgradeData = ActionDurationUpgrade | CurrencyCapacityUpgrade;

export async function loadUpgradeData(): Promise<UpgradeData[]> {
  const response = await fetch("/data/upgrades.json");
  if (!response.ok) {
    throw new Error(`Failed to load upgrade data: ${response.status}`);
  }

  return (await response.json()) as UpgradeData[];
}
