import { Status, Skeleton } from "@shared/ui/Feedback";
import { MarketTable } from "../components/MarketTable";
import { useMarketPage } from "../hooks/useMarketPage";
import { Metrics } from "../components/Metrics";
import { MarketBreadth } from "../components/MarketBreadth";
export function Market() {
  const {
    state: { queries, market, global, rows, filters, draft },
    functions: { sort, filter, reset, changeSearch }
  } = useMarketPage();
  return (
    <>
      <div className='market-heading'>
        <h1>Обзор рынка</h1>
        <MarketBreadth coins={market.data?.data ?? []} />
      </div>
      <Status queries={queries} />
      {!global.data && global.isPending ? <Skeleton /> : <Metrics data={global.data?.data.data} />}
      <section>
        <div className='sectitle'>
          <h2>Криптовалюты</h2>
          <span>Топ-100 по капитализации</span>
        </div>
        <div className='filters'>
          <label className='wide'>
            Поиск
            <input
              value={draft}
              placeholder='Название или тикер'
              onChange={(e) => changeSearch(e.target.value)}
            />
          </label>
          <label>
            Цена от, $
            <input
              type='number'
              min='0'
              placeholder='0'
              value={filters.min}
              onChange={(e) => filter({ min: e.target.value })}
            />
          </label>
          <label>
            Цена до, $
            <input
              type='number'
              min='0'
              placeholder='Без лимита'
              value={filters.max}
              onChange={(e) => filter({ max: e.target.value })}
            />
          </label>
          <button className='quiet' onClick={reset}>
            Сбросить
          </button>
        </div>
        {!market.data && market.isPending ? (
          <Skeleton />
        ) : (
          <MarketTable
            rows={rows}
            filters={filters}
            sort={sort}
            hasCoins={Boolean(market.data?.data.length)}
          />
        )}
      </section>
    </>
  );
}
