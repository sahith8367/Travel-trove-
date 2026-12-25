import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { itineraryService } from '../services/itineraryService.js';

export function useItinerary(id, enabled = true) {
  return useQuery({
    queryKey: ['itinerary', id],
    queryFn: () => itineraryService.getById(id),
    enabled: Boolean(id) && enabled,
    retry: false,
  });
}

export function useMyItineraries(enabled = true) {
  return useQuery({
    queryKey: ['itineraries', 'mine'],
    queryFn: itineraryService.getMine,
    enabled,
  });
}

export function useFollowingItineraries(enabled = true, fresh = false) {
  return useQuery({
    queryKey: ['itineraries', 'following'],
    queryFn: itineraryService.getFollowing,
    enabled,
    ...(fresh ? { staleTime: 0, refetchOnMount: 'always' } : {}),
  });
}

export function useClonedItineraries(enabled = true, fresh = false) {
  return useQuery({
    queryKey: ['itineraries', 'cloned'],
    queryFn: itineraryService.getCloned,
    enabled,
    ...(fresh ? { staleTime: 0, refetchOnMount: 'always' } : {}),
  });
}

export function useFavoriteItineraries(enabled = true) {
  return useQuery({
    queryKey: ['itineraries', 'favorites'],
    queryFn: itineraryService.getFavorites,
    enabled,
  });
}

export function useAllItineraries() {
  return useQuery({
    queryKey: ['admin', 'itineraries'],
    queryFn: itineraryService.getAll,
  });
}

export function useFollowItineraryMutation({ destinationId, itineraryId, onSuccess } = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id = itineraryId) => itineraryService.toggleFollow(id),
    onSuccess: (res, id) => {
      qc.invalidateQueries({ queryKey: ['itineraries'] });
      qc.invalidateQueries({ queryKey: ['destination'] });
      if (id) qc.invalidateQueries({ queryKey: ['itinerary', id] });
      if (destinationId) {
        qc.invalidateQueries({ queryKey: ['reviews', 'can-review', 'destination', destinationId] });
      } else {
        qc.invalidateQueries({ queryKey: ['reviews', 'can-review'] });
      }
      onSuccess?.(res);
    },
  });
}

export function useFavoriteItineraryMutation(itineraryId, onSuccess) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => itineraryService.toggleFavorite(itineraryId),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['itinerary', itineraryId] });
      qc.invalidateQueries({ queryKey: ['itineraries', 'favorites'] });
      onSuccess?.(res);
    },
  });
}

export function useCloneItineraryMutation({ destinationId, onSuccess } = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => itineraryService.clone(id),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['itineraries'] });
      if (destinationId) {
        qc.invalidateQueries({ queryKey: ['reviews', 'can-review', 'destination', destinationId] });
      } else {
        qc.invalidateQueries({ queryKey: ['reviews', 'can-review'] });
      }
      onSuccess?.(res);
    },
  });
}

export function useDeleteItineraryMutation(onSuccess, onError) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => itineraryService.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['itineraries'] });
      qc.invalidateQueries({ queryKey: ['admin', 'itineraries'] });
      qc.invalidateQueries({ queryKey: ['reviews', 'can-review'] });
      onSuccess?.();
    },
    onError,
  });
}
