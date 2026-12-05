import { useMemo, useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { marketQuery, metricsQuery } from "../api/queries";
import { useFilters } from "../store/useFilters";
import { selectMarket } from "../lib/selectMarket";
import { debounce } from "@shared/lib/debounce";
import { usePolling } from "@shared/hooks/usePolling";
export const useMarketPage = () => {
  const market = useQuery(marketQuery);
  const global = useQuery(metricsQuery);
  const filters = useFilters((s) => s.filters);
  const filter = useFilters((s) => s.filter);
  const sort = useFilters((s) => s.sort);
  const [draft, setDraft] = useState(filters.query);
  const search = useMemo(() => debounce((query: string) => filter({ query })), [filter]);
  useEffect(() => () => search.cancel(), [search]);
  const rows = useMemo(
    () => selectMarket(market.data?.data ?? [], filters),
    [market.data, filters]
  );
  const queries = [market, global];
  usePolling(() => queries.forEach((q) => void q.refetch({ cancelRefetch: false })));
  return {
    state: { draft, rows, filters, market, global, queries },
    functions: {
      sort,
      filter,
      changeSearch: (value: string) => {
        setDraft(value);
        search(value);
      },
      reset: () => {
        search.cancel();
        setDraft("");
        filter({ query: "", min: "", max: "" });
      }
    }
  };
};
