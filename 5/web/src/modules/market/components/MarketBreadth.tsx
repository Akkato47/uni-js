import type { CoinData } from "../api/queries";

export function MarketBreadth({ coins }: { coins: CoinData[] }) {
  const moves = coins
    .map((coin) => coin.price_change_percentage_24h)
    .filter((value) => value != null);
  if (!moves.length) return null;
  const up = moves.filter((value) => value > 0).length;
  const down = moves.filter((value) => value < 0).length;
  const unchanged = moves.length - up - down;
  return (
    <figure
      className='breadth'
      aria-label={`За сутки выросли: ${up}, без изменения: ${unchanged}, упали: ${down}`}
    >
      <figcaption>
        <span className='up'>↑ {up}</span>Динамика топ-100 за сутки
        <span className='down'>↓ {down}</span>
      </figcaption>
      <div className='breadth-bar' aria-hidden='true'>
        {up > 0 && <i className='gain' style={{ flex: up }} />}
        {unchanged > 0 && <i style={{ flex: unchanged }} />}
        {down > 0 && <i className='loss' style={{ flex: down }} />}
      </div>
    </figure>
  );
}
