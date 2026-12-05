import type { FormEventHandler } from "react";
import type { CoinData } from "@modules/market/api/queries";
interface Props {
  coins: CoinData[];
  message: string;
  onSubmit: FormEventHandler<HTMLFormElement>;
}
export const PurchaseForm = ({ coins, message, onSubmit }: Props) => (
  <form onSubmit={onSubmit}>
    <label>
      Монета
      <select required name='coin' defaultValue=''>
        <option value='' disabled>
          Выберите монету
        </option>
        {coins.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name} ({c.symbol.toUpperCase()})
          </option>
        ))}
      </select>
    </label>
    <label>
      Количество
      <input required name='quantity' min='0' step='any' type='number' placeholder='0,00' />
    </label>
    <label>
      Цена покупки за монету, $
      <input required name='price' min='0' step='any' type='number' placeholder='0,00' />
    </label>
    <button className='primary' disabled={!coins.length}>
      Добавить покупку
    </button>
    <p role='status'>{message}</p>
  </form>
);
