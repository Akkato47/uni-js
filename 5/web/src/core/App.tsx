import { useEffect } from "react";
import { Market } from "@modules/market/pages/MarketPage";
import { Coin } from "@modules/market/pages/CoinPage";
import { Portfolio } from "@modules/portfolio/pages/PortfolioPage";
import { watchStorage } from "@modules/portfolio/store/usePortfolioStore";
import { useRoute } from "./useRoute";
export function App() {
  const route = useRoute();
  const coin = route.match(/^\/coin\/([a-z0-9][a-z0-9_-]{0,119})$/);
  useEffect(watchStorage, []);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [route]);
  return (
    <>
      <header>
        <nav aria-label='Основная навигация'>
          <a className='brand' href='#/'>
            <svg className='brand-mark' viewBox='0 0 24 24' aria-hidden='true'>
              <path
                d='M5 10v12m7-18v15m7-18v13'
                fill='none'
                stroke='currentColor'
                strokeWidth='2'
              />
              <path d='M2 13h6v6H2zm7-5h6v7H9zm7-4h6v6h-6z' fill='currentColor' />
            </svg>
            Курс
          </a>
          <a href='#/' aria-current={route === "/" ? "page" : undefined}>
            Рынок
          </a>
          <a href='#/portfolio' aria-current={route === "/portfolio" ? "page" : undefined}>
            Портфель
          </a>
        </nav>
      </header>
      <main>
        {route === "/" ? (
          <Market />
        ) : route === "/portfolio" ? (
          <Portfolio />
        ) : coin ? (
          <Coin id={coin[1]} key={coin[1]} />
        ) : (
          <section>
            <h1>Страница не найдена</h1>
            <a href='#/'>Вернуться на рынок</a>
          </section>
        )}
      </main>
      <footer>
        Рыночные данные · <a href='https://www.coingecko.com/'>CoinGecko</a>
      </footer>
    </>
  );
}
