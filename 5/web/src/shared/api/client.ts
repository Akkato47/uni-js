import { z } from "zod";
export const getSnapshot = async <T>(path: string, schema: z.ZodType<T>, signal: AbortSignal) => {
  const response = await fetch("/api/" + path, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(22000)])
  });
  if (!response.ok)
    throw new Error(
      response.status === 429
        ? "CoinGecko временно ограничил запросы."
        : "Источник данных недоступен."
    );
  return z
    .object({ data: schema, updated: z.iso.datetime(), warning: z.string().optional() })
    .parse(await response.json());
};
