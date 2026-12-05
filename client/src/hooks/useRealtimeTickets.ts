import { useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { getAuthToken } from '../services/api.service';

interface UseRealtimeTicketsOptions {
  enabled: boolean;
  activeTicketId?: string | null;
  onTicketUpdated: (ticketId?: string) => void;
  onCommentAdded: (ticketId?: string) => void;
}

type ViteImportMeta = ImportMeta & {
  env?: Record<string, string | undefined>;
};

export function useRealtimeTickets({
  enabled,
  activeTicketId,
  onTicketUpdated,
  onCommentAdded,
}: UseRealtimeTicketsOptions): void {
  const socketRef = useRef<Socket | null>(null);
  const onTicketUpdatedRef = useRef(onTicketUpdated);
  const onCommentAddedRef = useRef(onCommentAdded);

  onTicketUpdatedRef.current = onTicketUpdated;
  onCommentAddedRef.current = onCommentAdded;

  useEffect(() => {
    const token = getAuthToken();
    if (!enabled || !token) {
      socketRef.current?.disconnect();
      socketRef.current = null;
      return;
    }

    const metaEnv = (import.meta as ViteImportMeta).env;
    const socketUrl = metaEnv?.VITE_SOCKET_URL || window.location.origin;
    const socket = io(socketUrl, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    socketRef.current = socket;

    socket.on('ticket:updated', (payload?: { ticketId?: string }) => {
      onTicketUpdatedRef.current(payload?.ticketId);
    });

    socket.on('comment:added', (payload?: { ticketId?: string }) => {
      onCommentAddedRef.current(payload?.ticketId);
    });

    return () => {
      socket.off('ticket:updated');
      socket.off('comment:added');
      socket.disconnect();
      socketRef.current = null;
    };
  }, [enabled]);

  useEffect(() => {
    const socket = socketRef.current;
    if (!socket || !activeTicketId) return;

    socket.emit('join:ticket', activeTicketId);
    return () => {
      socket.emit('leave:ticket', activeTicketId);
    };
  }, [activeTicketId]);
}
