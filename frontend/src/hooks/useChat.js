import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { chatService } from '../services/chatService.js';

export function appendMessageToCache(qc, roomId, msg) {
  if (!msg) return;
  qc.setQueryData(['messages', roomId], (old) => {
    if (!old?.data) return { data: [msg], pagination: { total: 1 } };
    if (msg._id && old.data.some((m) => m._id === msg._id)) return old;
    return {
      ...old,
      data: [msg, ...old.data],
      pagination: old.pagination ? { ...old.pagination, total: (old.pagination.total ?? old.data.length) + 1 } : undefined,
    };
  });
}

export function useChatRoom(roomId) {
  return useQuery({
    queryKey: ['chatroom', roomId],
    queryFn: () => chatService.getRoomById(roomId),
    retry: false,
    refetchInterval: (query) => (query.state.status === 'error' ? false : 5000),
  });
}

export function useChatMessages(roomId, enabled = true) {
  return useQuery({
    queryKey: ['messages', roomId],
    queryFn: () => chatService.getMessages(roomId),
    enabled,
    retry: false,
    refetchInterval: (query) => (query.state.status === 'error' ? false : 3000),
  });
}

export function usePublicChatRooms() {
  return useQuery({
    queryKey: ['chatrooms', 'public'],
    queryFn: chatService.getPublicRooms,
  });
}

export function useMyChatRooms(enabled = true) {
  return useQuery({
    queryKey: ['chatrooms', 'mine'],
    queryFn: chatService.getMyRooms,
    enabled,
  });
}

export function useMyInvitations(enabled = true) {
  return useQuery({
    queryKey: ['chatrooms', 'invitations'],
    queryFn: chatService.getMyInvitations,
    enabled,
  });
}

export function useSendMessageMutation(roomId, { onSuccess, onError } = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (text) => chatService.sendMessage(roomId, text),
    onSuccess: (res) => {
      appendMessageToCache(qc, roomId, res?.data);
      onSuccess?.(res);
    },
    onError: (e) => onError?.(e, 'Could not send message.'),
  });
}

export function useChatRoomActions(roomId, { onRoomRemoved, onError } = {}) {
  const qc = useQueryClient();

  const invalidateAll = () => {
    qc.invalidateQueries({ queryKey: ['chatrooms'] });
    qc.invalidateQueries({ queryKey: ['reviews', 'can-review'] });
  };

  const leaveMutation = useMutation({
    mutationFn: (id = roomId) => chatService.leaveRoom(id),
    onSuccess: (data) => {
      invalidateAll();
      onRoomRemoved?.(data, 'left');
    },
    onError: (e) => onError?.(e, 'Could not leave group.'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id = roomId) => chatService.deleteRoom(id),
    onSuccess: (data) => {
      invalidateAll();
      onRoomRemoved?.(data, 'deleted');
    },
    onError: (e) => onError?.(e, 'Could not delete group.'),
  });

  const removeMemberMutation = useMutation({
    mutationFn: (memberId) => chatService.removeMember(roomId, memberId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['chatroom', roomId] });
      invalidateAll();
    },
    onError: (e) => onError?.(e, 'Could not remove member.'),
  });

  return { leaveMutation, deleteMutation, removeMemberMutation };
}
