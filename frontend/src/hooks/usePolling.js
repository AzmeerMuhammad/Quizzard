import { useEffect, useRef } from "react";

export function usePolling(callback, interval = 15000) {
  const latest = useRef(callback);
  latest.current = callback;
  useEffect(() => {
    let pending = false;
    const tick = async () => {
      if (document.hidden || pending) return;
      pending = true;
      try {
        await latest.current();
      } finally {
        pending = false;
      }
    };
    tick();
    const timer = setInterval(tick, interval);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [interval]);
}
