import { useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import { API_BASE_URL } from '../api';
import type { SocketStatus, WebhookRequest } from '../types';

interface UseSocketOptions {
  sessionId: string | null;
  onWebhookReceived: (request: WebhookRequest) => void;
  onRequestDeleted: (id: string) => void;
  onRequestsCleared: () => void;
}

export function useSocket({
  sessionId,
  onWebhookReceived,
  onRequestDeleted,
  onRequestsCleared,
}: UseSocketOptions): SocketStatus {
  const [status, setStatus] = useState<SocketStatus>('connecting');
  const socketRef = useRef<Socket | null>(null);
  const sessionIdRef = useRef<string | null>(sessionId);
  const callbacksRef = useRef({
    onWebhookReceived,
    onRequestDeleted,
    onRequestsCleared,
  });

  callbacksRef.current = {
    onWebhookReceived,
    onRequestDeleted,
    onRequestsCleared,
  };
  sessionIdRef.current = sessionId;

  useEffect(() => {
    const socket = io(API_BASE_URL, {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    });

    socketRef.current = socket;

    const joinCurrentSession = () => {
      if (sessionIdRef.current) {
        socket.emit('session:join', sessionIdRef.current);
      }
    };

    socket.on('connect', () => {
      setStatus('connected');
      joinCurrentSession();
    });

    socket.on('disconnect', () => {
      setStatus('disconnected');
    });

    socket.io.on('reconnect_attempt', () => {
      setStatus('connecting');
    });

    socket.on('connect_error', () => {
      setStatus('disconnected');
    });

    socket.on('webhook:received', (record: WebhookRequest) => {
      callbacksRef.current.onWebhookReceived(record);
    });

    socket.on('request:deleted', (payload: { id: string }) => {
      callbacksRef.current.onRequestDeleted(payload.id);
    });

    socket.on('requests:cleared', () => {
      callbacksRef.current.onRequestsCleared();
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (socketRef.current?.connected && sessionId) {
      socketRef.current.emit('session:join', sessionId);
    }
  }, [sessionId]);

  return status;
}
