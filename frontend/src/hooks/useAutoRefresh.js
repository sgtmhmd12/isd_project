
import { useEffect } from "react";

export default function useAutoRefresh(callback, delay = 60000) {
  useEffect(() => {
    const interval = setInterval(callback, delay);
    return () => clearInterval(interval);
  }, [callback, delay]);
}
