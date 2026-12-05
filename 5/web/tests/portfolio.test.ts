import assert from "node:assert/strict";
import test from "node:test";
import { portfolio, purchaseSchema, type Purchase } from "../src/modules/portfolio/lib/portfolio";
import { debounce } from "../src/shared/lib/debounce";
const buy: Purchase = {
  coin: "bitcoin",
  name: "Bitcoin",
  price: 10,
  quantity: 2,
  date: "2026-12-06T12:00:00Z"
};
test("multiple buys use total cost basis and current price", () => {
  const total = portfolio([buy, { ...buy, price: 20, quantity: 1 }], { bitcoin: 15 });
  assert.equal(total.value, 45);
  assert.equal(total.pnl, 5);
  assert.equal(total.positions.length, 1);
});
test("missing quote leaves totals unavailable and zero is a real price", () => {
  assert.equal(portfolio([buy], {}).pnl, null);
  assert.equal(portfolio([buy], { bitcoin: 0 }).pnl, -20);
  assert.equal(purchaseSchema.safeParse({ ...buy, quantity: -2 }).success, false);
});
test("debounce applies only the last input", async () => {
  const values: string[] = [];
  const search = debounce((v: string) => values.push(v), 10);
  search("b");
  search("bi");
  search("btc");
  assert.deepEqual(values, []);
  await new Promise((resolve) => setTimeout(resolve, 30));
  assert.deepEqual(values, ["btc"]);
});
