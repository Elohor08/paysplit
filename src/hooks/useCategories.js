import { useQuery } from "@tanstack/react-query";
import { setupService } from "../services/setupService";

export default function useCategories() {
  return useQuery({
    queryKey: ["categories"],
    queryFn: setupService.getCategories,
    staleTime: Infinity,
  });
}