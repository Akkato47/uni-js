import { create } from "zustand";
export const columns = [
  ["market_cap_rank", "Ранг"],
  ["name", "Монета"],
  ["current_price", "Цена"],
  ["price_change_percentage_24h", "За 24 ч"],
  ["market_cap", "Капитализация"]
] as const;
export type SortField = (typeof columns)[number][0];
export interface Filters {
  query: string;
  min: string;
  max: string;
  field: SortField;
  direction: 1 | -1;
}
const initial: Filters = { query: "", min: "", max: "", field: "market_cap_rank", direction: 1 };
export const useFilters = create<{
  filters: Filters;
  filter: (patch: Partial<Filters>) => void;
  sort: (field: SortField) => void;
}>((set) => ({
  filters: initial,
  filter: (patch) => set((s) => ({ filters: { ...s.filters, ...patch } })),
  sort: (field) =>
    set(({ filters }) => ({
      filters: {
        ...filters,
        field,
        direction: filters.field === field && filters.direction === 1 ? -1 : 1
      }
    }))
}));
