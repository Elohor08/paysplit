import { useQuery } from "@tanstack/react-query";
import { walletService } from "../services/walletService";
import asList from "../utils/asList";
import { ACCENT } from "../utils/walletStyles";

const FALLBACK = Object.keys(ACCENT);

// Accepts ["green", ...] or [{ key | value | name | id, hex? }, ...].
const keyOf = (c) => String(typeof c === "string" ? c : c?.key ?? c?.value ?? c?.name ?? c?.id ?? "").toLowerCase();

// Colour options for the wallet forms, from GET /wallets/accent-colors.
// Only colours the UI knows how to style are offered; the fixed list is used until it loads.
export default function useAccentColors() {
  const { data } = useQuery({
    queryKey: ["wallet-accent-colors"],
    queryFn: walletService.accentColors,
    staleTime: Infinity,
  });
  const fromApi = asList(data?.colors ?? data?.accentColors ?? data).map(keyOf).filter((k) => ACCENT[k]);
  return fromApi.length ? fromApi : FALLBACK;
}
