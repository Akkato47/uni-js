import { useState, type FormEvent } from "react";
import { useQueries, useQuery } from "@tanstack/react-query";
import { marketQuery, quotesQuery } from "@modules/market/api/queries";
import { usePolling } from "@shared/hooks/usePolling";
import { portfolio } from "../lib/portfolio";
import { usePurchases } from "./usePurchases";
export const usePortfolioPage = (owner: number) => {
  const market = useQuery(marketQuery);
  const purchases = usePurchases(owner);
  const { buys, add, error: storageError } = purchases;
  const coins = market.data?.data ?? [];
  const [selectedId, selectCoin] = useState("");
  const selected = coins.find((coin) => coin.id === selectedId);
  const quote = selected?.lastQuote;
  const cachedPrice = Boolean(market.data?.warning || market.error || !selected?.current_price);
  const prices: Record<string, number | null | undefined> = Object.fromEntries(
    coins.map((c) => [c.id, c.current_price])
  );
  const missing = [...new Set(buys.map((t) => t.coin))].filter(
    (id) => prices[id] == null && !market.isPending
  );
  const quotes = useQueries({ queries: missing.map(quotesQuery) });
  missing.forEach((id, i) => {
    prices[id] = quotes[i].data?.data[id]?.usd;
  });
  const queries = [market, ...quotes];
  usePolling(() => queries.forEach((q) => void q.refetch({ cancelRefetch: false })));
  const [message, setMessage] = useState("");
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    if (!selected || !quote || purchases.busy) return;
    try {
      await add({
        coin: selected.id,
        name: selected.name,
        quantity: Number(fields.get("quantity")),
        price: quote.price,
        date: new Date().toISOString()
      });
      setMessage("Покупка сохранена.");
      form.reset();
      selectCoin("");
    } catch {
      setMessage("");
    }
  };
  return {
    state: {
      market,
      queries,
      coins,
      buys,
      purchases,
      selected,
      quote,
      cachedPrice,
      storageError,
      message,
      ...portfolio(buys, prices)
    },
    functions: { submit, selectCoin }
  };
};
