import { money, percent } from "@shared/lib/format";
import type { CoinData } from "../api/queries";
import { columns, type Filters, type SortField } from "../store/useFilters";
interface Props {
  rows: CoinData[];
  filters: Filters;
  sort: (field: SortField) => void;
  hasCoins: boolean;
}
export const MarketTable = ({ rows, filters, sort, hasCoins }: Props) => (
  <div className='scroll'>
    <table>
      <thead>
        <tr>
          {columns.map(([key, label]) => (
            <th
              key={key}
              aria-sort={
                filters.field === key
                  ? filters.direction === 1
                    ? "ascending"
                    : "descending"
                  : "none"
              }
            >
              <button onClick={() => sort(key)}>
                {label} {filters.field === key ? (filters.direction === 1 ? "↑" : "↓") : "↕"}
              </button>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((c) => (
          <tr key={c.id}>
            <td>{c.market_cap_rank}</td>
            <td>
              <a className='asset' href={"#/coin/" + c.id}>
                {c.image && <img loading='lazy' alt='' src={c.image} />}
                <b>{c.name}</b>
                <small>{c.symbol?.toUpperCase()}</small>
              </a>
            </td>
            <td>{c.current_price != null && money(c.current_price)}</td>
            <td className={(c.price_change_percentage_24h ?? 0) < 0 ? "down" : "up"}>
              {c.price_change_percentage_24h != null && percent(c.price_change_percentage_24h)}
            </td>
            <td>{c.market_cap != null && money(c.market_cap)}</td>
          </tr>
        ))}
      </tbody>
    </table>
    {!rows.length && (
      <p className='empty'>
        {hasCoins ? "Совпадений нет. Измените поиск или диапазон цен." : "Список монет пока пуст."}
      </p>
    )}
  </div>
);
