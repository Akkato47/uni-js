import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { candlesQuery, coinQuery, historyQuery, quotesQuery } from "../api/queries";
import { usePolling } from "@shared/hooks/usePolling";
export const currencies = ["USD", "EUR", "BTC"] as const;
export type Currency = (typeof currencies)[number];
export const useCoinPage = (id: string) => {
  const [days, setDays] = useState("7");
  const [view, setView] = useState<"line" | "candles">("line");
  const [currency, setCurrency] = useState<Currency>("USD");
  const [amount, setAmount] = useState("1");
  const asset = useQuery(coinQuery(id));
  const history = useQuery({ ...historyQuery(id, days), enabled: view === "line" });
  const candles = useQuery({ ...candlesQuery(id, days), enabled: view === "candles" });
  const quote = useQuery(quotesQuery(id));
  const queries = [asset, view === "line" ? history : candles, quote];
  usePolling(() => queries.forEach((q) => void q.refetch({ cancelRefetch: false })));
  const rates = quote.data?.data[id];
  const currencyKeys = { USD: "usd", EUR: "eur", BTC: "btc" } as const;
  const rate = rates?.[currencyKeys[currency]];
  const converted =
    amount !== "" && Number.isFinite(+amount) && +amount >= 0 && rate != null
      ? +amount * rate
      : null;
  return {
    state: {
      days,
      currency,
      amount,
      asset,
      history,
      candles,
      view,
      queries,
      coin: asset.data?.data[0],
      converted
    },
    functions: { setDays, setCurrency, setAmount, setView }
  };
};
