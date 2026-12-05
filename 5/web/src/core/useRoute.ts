import { useSyncExternalStore } from "react";
const listen = (callback: () => void) => {
  window.addEventListener("hashchange", callback);
  return () => window.removeEventListener("hashchange", callback);
};
export function useRoute() {
  return useSyncExternalStore(listen, () => location.hash.slice(1) || "/");
}
