import type { MetricsData } from "../api/queries";
import { number, percent, type Numeric } from "@shared/lib/format";
export function Metrics({ data }: { data?: MetricsData }) {
  const compact = (n: Numeric) =>
    n != null
      ? n.toLocaleString("ru-RU", { notation: "compact", maximumFractionDigits: 2 }) + " $"
      : "—";
  const entries = [
    [
      "Капитализация",
      compact(data?.total_market_cap?.usd),
      "Суммарная рыночная стоимость всех монет CoinGecko."
    ],
    [
      "Изменение за сутки",
      percent(data?.market_cap_change_percentage_24h_usd),
      "Изменение общей капитализации рынка за последние 24 часа."
    ],
    [
      "Объём торгов",
      compact(data?.total_volume?.usd),
      "Сумма сделок за последние 24 часа в долларах США."
    ],
    [
      "Доля Bitcoin",
      data?.market_cap_percentage?.btc != null
        ? number(data.market_cap_percentage.btc) + " %"
        : "—",
      "Доля Bitcoin в общей капитализации криптовалют."
    ]
  ];
  return (
    <div className='metrics'>
      {entries.map(([title, value, info]) => (
        <details key={title}>
          <summary>
            <span>{title}</span>
            <strong>{value}</strong>
          </summary>
          <p>{info}</p>
        </details>
      ))}
    </div>
  );
}
