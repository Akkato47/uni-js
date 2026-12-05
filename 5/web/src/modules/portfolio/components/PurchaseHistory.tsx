import { useState, type FormEvent } from "react";
import { money, number } from "@shared/lib/format";
import type { SavedPurchase, usePurchases } from "../hooks/usePurchases";
type Props = Pick<ReturnType<typeof usePurchases>, "buys" | "change" | "remove" | "busy">;
export function PurchaseHistory({ buys, change, remove, busy }: Props) {
  const [action, setAction] = useState<{ kind: "edit" | "delete"; buy: SavedPurchase } | null>(
    null
  );
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!action || busy) return;
    const data = new FormData(event.currentTarget);
    try {
      if (action.kind === "delete") await remove(action.buy);
      else await change(action.buy, Number(data.get("quantity")), Number(data.get("price")));
      setAction(null);
    } catch {
      /* Mutation error appears in the portfolio alert. */ setAction(null);
    }
  }
  return (
    <section className='history'>
      <h2>История покупок</h2>
      <table>
        <thead>
          <tr>
            <th>Дата</th>
            <th>Монета</th>
            <th>Количество</th>
            <th>Цена покупки</th>
            <th>Действия</th>
          </tr>
        </thead>
        <tbody>
          {buys.map((buy) => (
            <tr key={buy.id}>
              <td data-label='Дата'>{new Date(buy.date).toLocaleDateString("ru-RU")}</td>
              <td data-label='Монета'>
                <a href={"#/coin/" + buy.coin}>{buy.name}</a>
              </td>
              <td data-label='Количество'>{number(buy.quantity, 8)}</td>
              <td data-label='Цена покупки'>{money(buy.price)}</td>
              <td>
                {action?.buy.id === buy.id ? (
                  <form key={action.buy.version} className='history-editor' onSubmit={save}>
                    {action.kind === "edit" ? (
                      <>
                        <label>
                          Новое количество
                          <input
                            required
                            type='number'
                            step='any'
                            min='0'
                            name='quantity'
                            defaultValue={action.buy.quantity}
                          />
                        </label>
                        <label>
                          Новая цена, $
                          <input
                            required
                            type='number'
                            min='0'
                            step='any'
                            name='price'
                            defaultValue={action.buy.price}
                          />
                        </label>
                      </>
                    ) : (
                      <span>Удалить покупку {buy.name}?</span>
                    )}
                    <div>
                      <button disabled={busy}>
                        {action.kind === "edit" ? "Сохранить" : "Да, удалить"}
                      </button>
                      <button type='button' disabled={busy} onClick={() => setAction(null)}>
                        Отмена
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className='history-actions'>
                    <button onClick={() => setAction({ kind: "edit", buy })}>Изменить</button>
                    <button onClick={() => setAction({ kind: "delete", buy })}>Удалить</button>
                  </div>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
