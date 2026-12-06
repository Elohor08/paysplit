import api from "./api";
import { localApi } from "./localApi";
import { withFallback } from "../utils/localStore";

const unwrap = (res) => res.data?.data ?? res.data;

export const notificationService = {
  list: (params) =>
    withFallback(async () => unwrap(await api.get("/notifications", { params })), () => localApi.notifications(params)),
};
