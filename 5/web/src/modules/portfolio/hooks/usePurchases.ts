import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { accountRequest, notifyTabs } from "@shared/api/accountClient";
import { purchaseSchema, type Purchase } from "../lib/portfolio";
const savedSchema = z.intersection(
  purchaseSchema,
  z.object({ id: z.uuid(), version: z.number().int().positive() })
);
export type SavedPurchase = z.infer<typeof savedSchema>;
const listSchema = z.array(savedSchema);
const legacyPrefix = "kurs.buy.v1.";
async function migrateLegacy(owner: number) {
  let keys: string[];
  try {
    keys = Object.keys(localStorage).filter((key) => key.startsWith(legacyPrefix));
  } catch {
    return;
  }
  for (const key of keys) {
    let item: unknown;
    try {
      item = JSON.parse(localStorage.getItem(key) ?? "null");
    } catch {
      continue;
    }
    const parsed = purchaseSchema.safeParse(item);
    const id = key.slice(legacyPrefix.length);
    if (!parsed.success || !z.uuid().safeParse(id).success) continue;
    await accountRequest("purchases", "POST", { ...parsed.data, id }, owner);
    localStorage.removeItem(key);
  }
}
type Write = { method: "POST" | "PATCH" | "DELETE"; id?: string; body: unknown };
export function usePurchases(owner: number) {
  const client = useQueryClient();
  const key = ["purchases", owner] as const;
  const cacheKey = "kurs.portfolio." + owner;
  const signal = cacheKey + ".changed";
  const query = useQuery({
    queryKey: key,
    staleTime: 0,
    refetchOnWindowFocus: true,
    queryFn: async () => {
      await migrateLegacy(owner);
      const rows = listSchema.parse(await accountRequest("purchases", "GET", undefined, owner));
      try {
        localStorage.setItem(cacheKey, JSON.stringify(rows));
      } catch {
        /* Browser cache is optional. */
      }
      return rows;
    },
    placeholderData: () => {
      try {
        return listSchema.safeParse(JSON.parse(localStorage.getItem(cacheKey) ?? "null")).data;
      } catch {
        return undefined;
      }
    }
  });
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === signal) void client.invalidateQueries({ queryKey: ["purchases", owner] });
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [client, owner, signal]);
  const mutation = useMutation({
    mutationFn: ({ method, id, body }: Write) =>
      accountRequest(id ? "purchases/" + id : "purchases", method, body, owner),
    onSuccess: () => notifyTabs(signal),
    onSettled: () => client.invalidateQueries({ queryKey: key })
  });
  return {
    buys: query.data ?? [],
    loading: query.isPending,
    busy: mutation.isPending,
    error: mutation.error?.message || query.error?.message || "",
    add: (buy: Purchase) =>
      mutation.mutateAsync({ method: "POST", body: { ...buy, id: crypto.randomUUID() } }),
    change: (buy: SavedPurchase, quantity: number, price: number) =>
      mutation.mutateAsync({
        method: "PATCH",
        id: buy.id,
        body: { version: buy.version, quantity, price }
      }),
    remove: (buy: SavedPurchase) =>
      mutation.mutateAsync({ method: "DELETE", id: buy.id, body: { version: buy.version } })
  };
}
