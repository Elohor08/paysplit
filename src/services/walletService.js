import api from "./api";
import { localApi } from "./localApi";
import { remember, withFallback } from "../utils/localStore";
import asList from "../utils/asList";

const unwrap = (res) => res.data?.data ?? res.data;

export const walletService = {
  list: () =>
    withFallback(
      async () => {
        const data = unwrap(await api.get("/wallets"));
        remember("wallets", asList(data));
        return data;
      },
      () => localApi.listWallets()
    ),

  create: (payload) =>
    withFallback(async () => unwrap(await api.post("/wallets", payload)), () => localApi.createWallet(payload)),
};