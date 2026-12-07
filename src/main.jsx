
import React from "react";
import ReactDOM from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";

import App from "./App";
import "./index.css";

// Clear data left by the old local-storage fallback (removed). Sign-in sessions are kept.
const LEGACY = ["paysplit_local_", "paysplit_demo_", "paysplit_cache_", "paysplit_registry", "paysplit_admin_demo_", "paysplit_admin_state"];
try {
  Object.keys(localStorage)
    .filter((k) => LEGACY.some((p) => k.startsWith(p)))
    .forEach((k) => localStorage.removeItem(k));
} catch {
  /* storage unavailable: nothing to clean */
}

const queryClient = new QueryClient({
  defaultOptions: { queries: { refetchOnWindowFocus: false, retry: false } },
});

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
      <Toaster position="top-right" richColors />
    </QueryClientProvider>
  </React.StrictMode>
);
