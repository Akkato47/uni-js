import { useState, type FormEvent } from "react";
import { useQueries, useQuery } from "@tanstack/react-query";
import { marketQuery, quotesQuery } from "@modules/market/api/queries";
import { usePolling } from "@shared/hooks/usePolling";
import { portfolio } from "../lib/portfolio";
import { usePortfolioStore } from "../store/usePortfolioStore";
export const usePortfolioPage = () => {
  const market = useQuery(marketQuery);
  const buys = usePortfolioStore((s) => s.buys);
  const add = usePortfolioStore((s) => s.add);
  const storageError = usePortfolioStore((s) => s.storageError);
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
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    if (!selected || !quote) return;
    const saved = add({
      coin: selected.id,
      name: selected.name,
      quantity: Number(fields.get("quantity")),
      price: quote.price,
      date: new Date().toISOString()
    });
    setMessage(saved ? "Покупка сохранена." : "Проверьте количество и цену покупки.");
    if (saved) {
      form.reset();
      selectCoin("");
    }
  };
  return {
    state: {
      market,
      queries,
      coins,
      buys,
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
