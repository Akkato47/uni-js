import "../portfolio.css";
import { PurchaseForm } from "../components/PurchaseForm";
import { money } from "@shared/lib/format";
import { Status, Skeleton } from "@shared/ui/Feedback";
import { usePortfolioPage } from "../hooks/usePortfolioPage";
import { Allocation } from "../components/Allocation";
import { AccountGate } from "@modules/auth/AccountGate";
import { PurchaseHistory } from "../components/PurchaseHistory";
export function Portfolio() {
  return <AccountGate>{(user) => <AccountPortfolio key={user.id} owner={user.id} />}</AccountGate>;
}
function AccountPortfolio({ owner }: { owner: number }) {
  const {
    state: {
      buys,
      purchases,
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
  } = usePortfolioPage(owner);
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
            busy={purchases.busy || purchases.loading}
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
      {purchases.loading && <Skeleton />}
      {buys.length > 0 && <PurchaseHistory {...purchases} />}
    </>
  );
}
