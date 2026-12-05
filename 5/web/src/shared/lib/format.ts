export type Numeric = number | null | undefined;
export const number = (value: Numeric, digits = 2) =>
  typeof value === "number" && Number.isFinite(value)
    ? value.toLocaleString("ru-RU", { maximumFractionDigits: digits })
    : "—";
export const money = (value: Numeric) =>
  value == null ? "—" : number(value, value !== 0 && Math.abs(value) < 1 ? 8 : 2) + " $";
export const percent = (value: Numeric) =>
  value == null ? "—" : (value > 0 ? "+" : "") + number(value) + " %";
