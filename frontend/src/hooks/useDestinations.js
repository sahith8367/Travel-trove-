import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { destinationService } from '../services/destinationService.js';

export function useDestinationsList(params) {
  return useQuery({
    queryKey: ['destinations', params],
    queryFn: () => destinationService.list(params),
    placeholderData: (prev) => prev,
  });
}

export function useDestinationOptions(enabled = true) {
  return useQuery({
    queryKey: ['destinations', { limit: 50 }],
    queryFn: () => destinationService.list({ limit: 50 }).then((r) => r.data),
    enabled,
  });
}

export function useDestinationDetail(id) {
  return useQuery({
    queryKey: ['destination', id],
    queryFn: () => destinationService.getById(id),
    retry: false,
  });
}

export function useFavoriteGuides(enabled = true) {
  return useQuery({
    queryKey: ['destinations', 'favorites'],
    queryFn: destinationService.getFavorites,
    enabled,
  });
}

export function useDestinationPlaces(destinationId, params = {}, options = {}) {
  return useQuery({
    queryKey: options.queryKey ?? ['places', destinationId, params],
    queryFn: () => destinationService.getPlaces(destinationId, params),
    enabled: Boolean(destinationId) && (options.enabled ?? true),
    retry: options.retry,
  });
}

export function useToggleFavoriteGuide(id, onSuccess) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (targetId = id) => destinationService.toggleFavorite(targetId),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['destinations', 'favorites'] });
      onSuccess?.(res);
    },
  });
}
