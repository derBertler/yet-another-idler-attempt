import type { Currency } from "../currency";

const DIVINITY_ID = "divinity";

export class CurrencyManager {
  private currencies: Record<string, Currency> = {
    [DIVINITY_ID]: {
      id: DIVINITY_ID,
      amount: 0,
      max: 5,
      unlocked: true,
    },
  };

  get(id: string) {
    return this.currencies[id];
  }

  setAmount(id: string, amount: number) {
    const currency = this.currencies[id];
    if (!currency) return false;

    currency.amount = Math.max(0, Math.min(amount, currency.max));
    return true;
  }

  add(id: string, amount: number) {
    const currency = this.currencies[id];
    if (!currency || !currency.unlocked || amount <= 0) return 0;

    const before = currency.amount;
    currency.amount = Math.min(currency.amount + amount, currency.max);

    return currency.amount - before;
  }

  spend(id: string, amount: number) {
    const currency = this.currencies[id];
    if (!currency || amount < 0 || currency.amount < amount) return false;

    currency.amount -= amount;
    return true;
  }

  increaseMax(id: string, amount: number) {
    const currency = this.currencies[id];
    if (!currency || amount <= 0) return;

    currency.max += amount;
  }

  setMax(id: string, max: number) {
    const currency = this.currencies[id];
    if (!currency || max < 0) return false;

    currency.max = max;
    currency.amount = Math.min(currency.amount, max);
    return true;
  }

  unlock(id: string, max: number) {
    this.currencies[id] = {
      id,
      amount: 0,
      max,
      unlocked: true,
    };
  }

  getVisibleCurrencies() {
    return Object.values(this.currencies).filter(
      (currency) => currency.unlocked,
    );
  }
}
