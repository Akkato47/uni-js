import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { getSnapshot } from "@shared/api/client";
const metric = z.number().nullish();
const candle = z.tuple([z.number(), z.number(), z.number(), z.number(), z.number()]);
export type Candle = z.infer<typeof candle>;
export const candlesQuery = (id: string, days: string) =>
  queryOptions({
    queryKey: ["candles", id, days],
    queryFn: ({ signal }) => getSnapshot("candles/" + id + "?days=" + days, z.array(candle), signal)
  });
const coin = z.object({
  id: z.string(),
  name: z.string(),
  symbol: z.string(),
  image: z.string().nullish(),
  current_price: metric,
  market_cap_rank: metric,
  market_cap: metric,
  price_change_percentage_24h: metric
});
const coins = z.array(coin);
const usd = z.object({ usd: metric }).nullish();
const globalMarket = z.object({
  data: z.object({
    total_market_cap: usd,
    total_volume: usd,
    market_cap_change_percentage_24h_usd: metric,
    market_cap_percentage: z.object({ btc: metric }).nullish()
  })
});
export type CoinData = z.infer<typeof coin>;
export type MetricsData = z.infer<typeof globalMarket>["data"];
export const marketQuery = queryOptions({
  queryKey: ["market"],
  queryFn: ({ signal }) => getSnapshot("market", coins, signal)
});
export const metricsQuery = queryOptions({
  queryKey: ["global"],
  queryFn: ({ signal }) => getSnapshot("global", globalMarket, signal)
});
export const coinQuery = (id: string) =>
  queryOptions({
    queryKey: ["coin", id],
    queryFn: ({ signal }) => getSnapshot("coin/" + id, coins, signal)
  });
export const quotesQuery = (id: string) =>
  queryOptions({
    queryKey: ["quote", id],
    queryFn: ({ signal }) =>
      getSnapshot(
        "quote/" + id,
        z.record(z.string(), z.object({ usd: metric, eur: metric, btc: metric })),
        signal
      )
  });
export const historyQuery = (id: string, days: string) =>
  queryOptions({
    queryKey: ["history", id, days],
    queryFn: ({ signal }) =>
      getSnapshot(
        "history/" + id + "?days=" + days,
        z.object({ prices: z.array(z.tuple([z.number(), z.number()])) }),
        signal
      )
  });
