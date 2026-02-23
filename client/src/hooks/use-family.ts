import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@shared/routes";

export function useFamily() {
  const queryClient = useQueryClient();

  const { data, isLoading, error } = useQuery({
    queryKey: [api.family.get.path],
    queryFn: async () => {
      const res = await fetch(api.family.get.path, { credentials: "include" });
      if (res.status === 404) return null; // No family yet
      if (!res.ok) throw new Error("Failed to fetch family");
      return api.family.get.responses[200].parse(await res.json());
    },
  });

  const createFamilyMutation = useMutation({
    mutationFn: async (name: string) => {
      const res = await fetch(api.family.create.path, {
        method: api.family.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to create family");
      return api.family.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.family.get.path] });
      queryClient.invalidateQueries({ queryKey: [api.auth.me.path] }); // User role updates
    },
  });

  const addMemberMutation = useMutation({
    mutationFn: async (username: string) => {
      const res = await fetch(api.family.addMember.path, {
        method: api.family.addMember.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username }),
        credentials: "include",
      });
      if (!res.ok) {
        if (res.status === 404) throw new Error("User not found");
        throw new Error("Failed to add member");
      }
      return api.family.addMember.responses[200].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.family.get.path] });
    },
  });

  return {
    family: data?.family,
    members: data?.members || [],
    isLoading,
    error,
    createFamily: createFamilyMutation.mutateAsync,
    isCreating: createFamilyMutation.isPending,
    addMember: addMemberMutation.mutateAsync,
    isAdding: addMemberMutation.isPending,
  };
}
