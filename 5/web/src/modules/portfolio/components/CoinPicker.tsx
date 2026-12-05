import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import type { CoinData } from "@modules/market/api/queries";
import { debounce } from "@shared/lib/debounce";

interface Props {
  coins: CoinData[];
  selected?: CoinData;
  onSelect: (id: string) => void;
}

export function CoinPicker({ coins, selected, onSelect }: Props) {
  const id = useId();
  const list = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [term, setTerm] = useState("");
  const [index, setIndex] = useState(-1);
  const search = useMemo(() => debounce(setTerm), []);
  useEffect(() => () => search.cancel(), [search]);
  const options = useMemo(() => {
    const needle = term.trim().toLowerCase();
    return coins.filter(
      (c) => c.symbol.toLowerCase().includes(needle) || c.name.toLowerCase().includes(needle)
    );
  }, [coins, term]);
  const ready = draft === term;
  const active = ready && open ? options[index] : undefined;
  useEffect(() => {
    if (active) list.current?.children[index]?.scrollIntoView({ block: "nearest" });
  }, [active, index]);

  function choose(coin: CoinData) {
    search.cancel();
    onSelect(coin.id);
    setDraft("");
    setTerm("");
    setIndex(-1);
    setOpen(false);
  }
  function keyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
      if (ready && options.length)
        setIndex(
          event.key === "ArrowDown"
            ? Math.min(index + 1, options.length - 1)
            : index <= 0
              ? options.length - 1
              : index - 1
        );
    } else if (event.key === "Enter" && open) {
      event.preventDefault();
      const match = active ?? selected ?? (ready ? options[0] : undefined);
      if (match) choose(match);
    }
  }
  return (
    <div className='coin-picker'>
      <label htmlFor={id}>Монета</label>
      <input
        id={id}
        role='combobox'
        autoComplete='off'
        aria-autocomplete='list'
        aria-expanded={open}
        aria-controls={open ? id + "-list" : undefined}
        aria-activedescendant={active ? id + "-" + active.id : undefined}
        placeholder='Название или тикер'
        value={selected ? selected.name + " (" + selected.symbol.toUpperCase() + ")" : draft}
        onFocus={(e) => {
          setOpen(true);
          e.currentTarget.select();
        }}
        onClick={() => setOpen(true)}
        onBlur={() => {
          setOpen(false);
          setIndex(-1);
        }}
        onKeyDown={keyDown}
        onChange={(e) => {
          onSelect("");
          setDraft(e.target.value);
          search(e.target.value);
          setIndex(-1);
          setOpen(true);
        }}
      />
      {open && (
        <div className='coin-menu'>
          <ul id={id + "-list"} ref={list} role='listbox' aria-label='Подходящие монеты'>
            {ready &&
              options.map((coin, i) => (
                <li
                  role='option'
                  key={coin.id}
                  id={id + "-" + coin.id}
                  aria-selected={selected?.id === coin.id}
                  className={i === index ? "highlight" : undefined}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(coin)}
                >
                  <span>{coin.name}</span>
                  <small>{coin.symbol.toUpperCase()}</small>
                </li>
              ))}
          </ul>
          {(!ready || !options.length) && (
            <p role='status'>{ready ? "Монеты не найдены" : "Поиск…"}</p>
          )}
        </div>
      )}
    </div>
  );
}
