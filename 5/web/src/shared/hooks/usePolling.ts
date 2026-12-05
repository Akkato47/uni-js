import { useEffect, useRef } from "react";
export const usePolling = (refresh: () => void) => {
  const latest = useRef(refresh);
  useEffect(() => {
    latest.current = refresh;
  }, [refresh]);
  useEffect(() => {
    const timer = window.setInterval(() => latest.current(), 45000);
    return () => clearInterval(timer);
  }, []);
};
