import { PurchaseForm } from "../components/PurchaseForm";
import { money, number } from "@shared/lib/format";
import { Status, Skeleton } from "@shared/ui/Feedback";
import { usePortfolioPage } from "../hooks/usePortfolioPage";
import { Allocation } from "../components/Allocation";
export function Portfolio() {
  const {
    state: {
      buys,
      queries,
      storageError,
      market,
      message,
      coins,
      selected,
      quote,
      cachedPrice,
      cost,
      value,
      pnl,
      positions
    },
    functions: { submit, selectCoin }
  } = usePortfolioPage();
  return (
    <>
      <h1>Портфель</h1>
      <Status queries={queries} />
      {storageError && <aside role='alert'>{storageError}</aside>}
      <div className='metrics totals'>
        {(
          [
            ["Стоимость сейчас", value],
            ["Вложено", cost],
            ["Прибыль / убыток", pnl]
          ] as const
        ).map(([label, v], i) => (
          <div key={label}>
            <span>{label}</span>
            <strong className={i === 2 ? ((v ?? 0) < 0 ? "down" : (v ?? 0) > 0 ? "up" : "") : ""}>
              {money(v)}
            </strong>
          </div>
        ))}
      </div>
      <div className='detail'>
        <section>
          <h2>Структура портфеля</h2>
          {value !== null && value > 0 ? (
            <Allocation positions={positions} value={value} />
          ) : (
            <p className='empty'>
              {!buys.length
                ? "Добавьте первую покупку, чтобы увидеть доли монет."
                : value === null
                  ? "Для оценки нужны котировки всех монет."
                  : "Стоимость позиций равна нулю."}
            </p>
          )}
        </section>
        <section>
          <h2>Добавить покупку</h2>
          <PurchaseForm
            coins={coins}
            selected={selected}
            quote={quote}
            cachedPrice={cachedPrice}
            onSelect={selectCoin}
            message={message}
            onSubmit={submit}
          />
        </section>
      </div>
      {market.isPending && !coins.length && <Skeleton />}
      {buys.length > 0 && (
        <section>
          <h2>История покупок</h2>
          <div className='scroll'>
            <table>
              <thead>
                <tr>
                  <th>Дата</th>
                  <th>Монета</th>
                  <th>Количество</th>
                  <th>Цена покупки</th>
                </tr>
              </thead>
              <tbody>
                {buys.map((t) => (
                  <tr key={t.id}>
                    <td>{new Date(t.date).toLocaleDateString("ru-RU")}</td>
                    <td>
                      <a href={"#/coin/" + t.coin}>{t.name}</a>
                    </td>
                    <td>{number(t.quantity, 8)}</td>
                    <td>{money(t.price)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}
