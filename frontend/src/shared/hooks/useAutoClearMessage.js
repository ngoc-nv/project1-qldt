import { useEffect } from "react";

export function useAutoClearMessage(value, onClear, delay = 2000) {
  useEffect(() => {
    if (!value) return;
    const timer = setTimeout(() => {
      onClear("");
    }, delay);
    return () => clearTimeout(timer);
  }, [value, onClear, delay]);
}
