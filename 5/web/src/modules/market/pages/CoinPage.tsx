import { money, number, percent } from "@shared/lib/format";
import { HistoryChart } from "../components/HistoryChart";
import { Status, Skeleton } from "@shared/ui/Feedback";
import { useCoinPage, currencies, type Currency } from "../hooks/useCoinPage";
export function Coin({ id }: { id: string }) {
  const {
    state: { coin, asset, history, days, amount, currency, converted, queries },
    functions: { setDays, setAmount, setCurrency }
  } = useCoinPage(id);
  return (
    <>
      <a className='back' href='#/'>
        ← Рынок
      </a>
      <h1>
        {coin?.name || id} <small>{coin?.symbol?.toUpperCase()}</small>
      </h1>
      <Status queries={queries} />
      {asset?.data && !coin && <aside>Монета не найдена.</aside>}
      <div className='detail'>
        <section>
          <div className='sectitle'>
            <div>
              <h2>История цены</h2>
              <strong className='price'>{money(coin?.current_price)}</strong>
            </div>
            <span className={(coin?.price_change_percentage_24h ?? 0) < 0 ? "down" : "up"}>
              {percent(coin?.price_change_percentage_24h)} за сутки
            </span>
          </div>
          <div className='period'>
            {[
              ["1", "День"],
              ["7", "Неделя"],
              ["30", "Месяц"],
              ["365", "Год"]
            ].map(([d, label]) => (
              <button aria-pressed={d === days} key={d} onClick={() => setDays(d)}>
                {label}
              </button>
            ))}
          </div>
          {history.data?.data.prices?.length ? (
            <HistoryChart prices={history.data.data.prices} days={days} />
          ) : history.isPending ? (
            <Skeleton />
          ) : (
            <p className='empty'>История цены недоступна.</p>
          )}
        </section>
        <section>
          <h2>Конвертер</h2>
          <label>
            Количество {coin?.symbol?.toUpperCase()}
            <input
              type='number'
              min='0'
              step='any'
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </label>
          <label>
            Валюта
            <select value={currency} onChange={(e) => setCurrency(e.target.value as Currency)}>
              {currencies.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <output>
            {number(converted, currency === "BTC" ? 8 : 2)} {currency}
          </output>
        </section>
      </div>
    </>
  );
}
