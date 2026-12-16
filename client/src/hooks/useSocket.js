import { useEffect, useRef } from 'react';
import { io } from 'socket.io-client';

let sharedSocket = null;

export function getSocket() {
  if (!sharedSocket) {
    sharedSocket = io({
      autoConnect: true,
      reconnection: true,
    });
  }
  return sharedSocket;
}

export function useSocketEvents(handlers) {
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;

  useEffect(() => {
    const socket = getSocket();
    const entries = Object.entries(handlersRef.current || {});
    const wrapped = entries.map(([event]) => {
      const fn = (...args) => handlersRef.current?.[event]?.(...args);
      socket.on(event, fn);
      return [event, fn];
    });

    return () => {
      for (const [event, fn] of wrapped) {
        socket.off(event, fn);
      }
    };
  }, []);

  return getSocket();
}
