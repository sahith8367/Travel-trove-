import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { reviewService } from '../services/reviewService.js';

export function useTargetReviews({ targetType, targetId, location, activity, limit, enabled = true }) {
  return useQuery({
    queryKey: ['reviews', targetType, targetId, location, activity],
    queryFn: () =>
      reviewService.listByTarget({
        targetType,
        targetId,
        ...(limit ? { limit } : {}),
        ...(location?.trim() ? { location: location.trim() } : {}),
        ...(activity?.trim() ? { activity: activity.trim() } : {}),
      }),
    enabled: Boolean(targetId) && enabled,
  });
}

export function useAllReviews({ targetType, location, activity }) {
  return useQuery({
    queryKey: ['admin', 'reviews', targetType, location, activity],
    queryFn: () =>
      reviewService.listAll({
        ...(targetType ? { targetType } : {}),
        ...(location?.trim() ? { location: location.trim() } : {}),
        ...(activity?.trim() ? { activity: activity.trim() } : {}),
      }),
  });
}

export function useCanReview(targetType, targetId, userId) {
  return useQuery({
    queryKey: ['reviews', 'can-review', targetType, targetId, userId ?? 'anon'],
    queryFn: () => reviewService.canReview(targetType, targetId),
    enabled: Boolean(userId && targetId),
    staleTime: 0,
    refetchOnMount: 'always',
  });
}

export function useSubmitReviewMutation(targetType, targetId, onSuccess) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload) => reviewService.submit(payload),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['reviews', targetType, targetId] });
      onSuccess?.(res);
    },
  });
}
