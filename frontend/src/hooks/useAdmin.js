import { useQuery, useMutation } from '@tanstack/react-query';
import { adminService } from '../services/adminService.js';

export function useAdminStats(enabled = true) {
  return useQuery({
    queryKey: ['admin', 'stats'],
    queryFn: adminService.getStats,
    enabled,
  });
}

export function useAdminUsers(search = '') {
  return useQuery({
    queryKey: ['admin', 'users', search],
    queryFn: () => adminService.listUsers(search),
  });
}

export function useAdminGroups() {
  return useQuery({
    queryKey: ['admin', 'groups'],
    queryFn: adminService.listGroups,
  });
}

export function useAdminGroupMessages(groupId) {
  return useQuery({
    queryKey: ['admin', 'group-messages', groupId],
    queryFn: () => adminService.listGroupMessages(groupId),
    enabled: Boolean(groupId),
  });
}

export function useUploadImageMutation(onSuccess, onError) {
  return useMutation({
    mutationFn: (file) => adminService.uploadImage(file),
    onSuccess,
    onError,
  });
}
