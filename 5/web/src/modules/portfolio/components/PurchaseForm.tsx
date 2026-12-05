import type { FormEventHandler } from "react";
import type { CoinData } from "@modules/market/api/queries";
import { CoinPicker } from "./CoinPicker";
interface Props {
  busy: boolean;
  coins: CoinData[];
  selected?: CoinData;
  quote?: { price: number; updated: string };
  cachedPrice: boolean;
  onSelect: (id: string) => void;
  message: string;
  onSubmit: FormEventHandler<HTMLFormElement>;
}
export const PurchaseForm = ({
  busy,
  coins,
  selected,
  quote,
  cachedPrice,
  onSelect,
  message,
  onSubmit
}: Props) => (
  <form onSubmit={onSubmit}>
    <CoinPicker coins={coins} selected={selected} onSelect={onSelect} />
    <label>
      Количество
      <input required name='quantity' min='0' step='any' type='number' placeholder='0,00' />
    </label>
    <label>
      Цена покупки за монету, $
      <input
        readOnly
        value={quote?.price ?? ""}
        placeholder={selected ? "Котировка недоступна" : "Выберите монету"}
      />
    </label>
    {quote && (
      <p className='quote-date'>
        {cachedPrice ? "Цена из кэша" : "Рыночная цена"} ·{" "}
        {new Date(quote.updated).toLocaleString("ru-RU")}
      </p>
    )}
    <button className='primary' disabled={!quote || busy}>
      Добавить покупку
    </button>
    <p role='status'>{message}</p>
  </form>
);
