import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { z } from "zod";

type InsertMetricInput = z.infer<typeof api.metrics.create.input>;

export function useMetrics() {
  const queryClient = useQueryClient();

  const { data: metrics = [], isLoading } = useQuery({
    queryKey: [api.metrics.list.path],
    queryFn: async () => {
      const res = await fetch(api.metrics.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch metrics");
      return api.metrics.list.responses[200].parse(await res.json());
    },
  });

  const addMetricMutation = useMutation({
    mutationFn: async (data: InsertMetricInput) => {
      const res = await fetch(api.metrics.create.path, {
        method: api.metrics.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to add metric");
      return api.metrics.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.metrics.list.path] });
    },
  });

  return {
    metrics,
    isLoading,
    addMetric: addMetricMutation.mutateAsync,
    isAdding: addMetricMutation.isPending,
  };
}
