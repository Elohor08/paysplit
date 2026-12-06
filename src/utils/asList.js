export default function asList(data) {
  if (Array.isArray(data)) return data;
  return data?.items ?? data?.wallets ?? data?.beneficiaries ?? data?.results ?? data?.data ?? [];
}