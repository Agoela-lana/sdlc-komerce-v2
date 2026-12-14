import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { marketingApi } from '@/services/api';
import { queryKeys } from '@/lib/queryKeys';
import { buildDefaultMarketingCatalog } from '@/lib/marketing';

export function useMarketingCategoriesQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.marketing.categories,
    queryFn: () => marketingApi.listCategories(),
    initialData: () => buildDefaultMarketingCatalog(),
    staleTime: 0,
    enabled,
  });
}

export function useMarketingCategoryMutations() {
  const queryClient = useQueryClient();
  const sync = (data: Awaited<ReturnType<typeof marketingApi.listCategories>>) => {
    queryClient.setQueryData(queryKeys.marketing.categories, data);
  };

  const createMutation = useMutation({
    mutationFn: (payload: { name: string; weight: number }) => marketingApi.createCategory(payload),
    onSuccess: sync,
  });

  const updateMutation = useMutation({
    mutationFn: (payload: { originalKey: string; name: string; weight: number }) =>
      marketingApi.updateCategory(payload.originalKey, {
        name: payload.name,
        weight: payload.weight,
      }),
    onSuccess: sync,
  });

  const deleteMutation = useMutation({
    mutationFn: (key: string) => marketingApi.deleteCategory(key),
    onSuccess: sync,
  });

  const resetMutation = useMutation({
    mutationFn: () => marketingApi.resetCategories(),
    onSuccess: sync,
  });

  return {
    createCategory: createMutation.mutateAsync,
    updateCategory: updateMutation.mutateAsync,
    deleteCategory: deleteMutation.mutateAsync,
    resetCategories: resetMutation.mutateAsync,
    busy:
      createMutation.isPending ||
      updateMutation.isPending ||
      deleteMutation.isPending ||
      resetMutation.isPending,
  };
}
