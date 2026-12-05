import type { CoinData } from "../api/queries";
import type { Filters } from "../store/useFilters";
export function selectMarket(coins: CoinData[], { query, min, max, field, direction }: Filters) {
  const term = query.trim().toLowerCase();
  return coins
    .filter(
      (c) =>
        [c.name, c.symbol].some((s) => s?.toLowerCase().includes(term)) &&
        (min === "" || (c.current_price != null && c.current_price >= Number(min))) &&
        (max === "" || (c.current_price != null && c.current_price <= Number(max)))
    )
    .sort((a, b) => {
      const x = a[field],
        y = b[field];
      if (x == null || y == null) return Number(x == null) - Number(y == null);
      return direction * (typeof x === "string" ? x.localeCompare(String(y)) : x - Number(y));
    });
}
