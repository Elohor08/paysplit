import { useEffect, useState } from "react";

// Bumps when another browser tab changes localStorage, so admin pages refresh live.
export function useStorageVersion() {
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const onChange = () => setVersion((n) => n + 1);
    window.addEventListener("storage", onChange);
    return () => window.removeEventListener("storage", onChange);
  }, []);
  return version;
}
