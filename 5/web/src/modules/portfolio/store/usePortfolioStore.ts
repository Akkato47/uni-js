import { create } from "zustand";
import { purchaseSchema, type Purchase } from "../lib/portfolio";
const prefix = "kurs.buy.v1.";
type SavedPurchase = Purchase & { id: string };
interface State {
  buys: SavedPurchase[];
  storageError: string;
  read: () => void;
  add: (buy: Purchase) => boolean;
}
export const usePortfolioStore = create<State>((set, get) => ({
  buys: [],
  storageError: "",
  read: () => {
    try {
      const buys: SavedPurchase[] = [];
      for (const id of Object.keys(localStorage).filter((key) => key.startsWith(prefix))) {
        try {
          const parsed = purchaseSchema.safeParse(JSON.parse(localStorage.getItem(id) ?? "null"));
          if (parsed.success) buys.push({ ...parsed.data, id });
        } catch {
          /* Keep other purchases when one record is malformed. */
        }
      }
      set({ buys: buys.sort((a, b) => b.date.localeCompare(a.date)), storageError: "" });
    } catch {
      set({ storageError: "Браузер запретил чтение портфеля." });
    }
  },
  add: (buy) => {
    if (!purchaseSchema.safeParse(buy).success) return false;
    try {
      localStorage.setItem(prefix + crypto.randomUUID(), JSON.stringify(buy));
      get().read();
      return true;
    } catch {
      set({ storageError: "Не удалось сохранить покупку в браузере." });
      return false;
    }
  }
}));
export const watchStorage = () => {
  const sync = (e: StorageEvent) => {
    if (e.key === null || e.key.startsWith(prefix)) usePortfolioStore.getState().read();
  };
  window.addEventListener("storage", sync);
  usePortfolioStore.getState().read();
  return () => window.removeEventListener("storage", sync);
};
