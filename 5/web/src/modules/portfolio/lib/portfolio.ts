import { z } from "zod";
export const purchaseSchema = z
  .object({
    coin: z.string().regex(/^[a-z0-9][a-z0-9_-]{0,119}$/),
    name: z.string(),
    quantity: z.number().positive(),
    price: z.number().positive(),
    date: z.iso.datetime()
  })
  .refine((t) => Number.isFinite(t.quantity * t.price));
export type Purchase = z.infer<typeof purchaseSchema>;
export type Position = { id: string; name: string; quantity: number; value: number | null };
export const portfolio = (
  transactions: Purchase[],
  prices: Record<string, number | null | undefined>
) => {
  const groups = new Map<string, Omit<Position, "value">>();
  let cost = 0;
  for (const buy of transactions) {
    cost += buy.quantity * buy.price;
    const group = groups.get(buy.coin) ?? { id: buy.coin, name: buy.name, quantity: 0 };
    group.quantity += buy.quantity;
    groups.set(buy.coin, group);
  }
  const positions = [...groups.values()].map((group) => {
    const price = prices[group.id];
    return { ...group, value: price == null ? null : group.quantity * price };
  });
  const value = positions.some((p) => p.value === null)
    ? null
    : positions.reduce((sum, p) => sum + (p.value ?? 0), 0);
  return { positions, cost, value, pnl: value === null ? null : value - cost };
};
