"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { io, Socket } from "socket.io-client";
import { useOrganisation } from "@/contexts/organisation-context";
import type { RealtimeEventType } from "@/lib/realtime-bus";

type RealtimeListener = (payload: Record<string, unknown>) => void;

interface RealtimeContextValue {
  isConnected: boolean;
  joinMemberRoom: (memberId: string) => void;
  subscribe: (event: RealtimeEventType, listener: RealtimeListener) => () => void;
}

const RealtimeContext = createContext<RealtimeContextValue>({
  isConnected: false,
  joinMemberRoom: () => {},
  subscribe: () => () => {},
});

const ALL_EVENTS: RealtimeEventType[] = [
  "EMPLOYEE_ONLINE",
  "EMPLOYEE_BUSY",
  "EMPLOYEE_OFFLINE",
  "LEAD_CREATED",
  "LEAD_ASSIGNED",
  "LEAD_UPDATED",
  "LEAD_RETURNED",
  "LEAD_CONNECTED",
  "LEAD_CALL_UPDATED",
  "PAYMENT_RECEIVED",
  "QUEUE_UPDATED",
];

export function RealtimeProvider({ children }: { children: React.ReactNode }) {
  const { activeOrgId } = useOrganisation();
  const [isConnected, setIsConnected] = useState(false);
  const socketRef = useRef<Socket | null>(null);
  const listenersRef = useRef<Map<RealtimeEventType, Set<RealtimeListener>>>(
    new Map()
  );
  const memberIdRef = useRef<string>("");
  const activeOrgIdRef = useRef<string | undefined>(activeOrgId);
  activeOrgIdRef.current = activeOrgId;

  useEffect(() => {
    const socket = io({
      path: "/socket.io",
      withCredentials: true,
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 10000,
    });

    socketRef.current = socket;

    socket.on("connect", () => {
      setIsConnected(true);
      if (activeOrgIdRef.current) {
        socket.emit("join:org", activeOrgIdRef.current);
      }
      if (memberIdRef.current) {
        socket.emit("join:member", memberIdRef.current);
      }
    });

    socket.on("disconnect", () => {
      setIsConnected(false);
    });

    for (const evt of ALL_EVENTS) {
      socket.on(evt, (payload: Record<string, unknown>) => {
        const set = listenersRef.current.get(evt);
        if (!set) return;
        for (const fn of set) {
          try {
            fn(payload || {});
          } catch (err) {
            console.error(`Realtime listener error (${evt}):`, err);
          }
        }
      });
    }

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (activeOrgId && isConnected && socketRef.current) {
      socketRef.current.emit("join:org", activeOrgId);
    }
  }, [activeOrgId, isConnected]);

  const joinMemberRoom = useCallback((memberId: string) => {
    memberIdRef.current = memberId;
    if (memberId && socketRef.current?.connected) {
      socketRef.current.emit("join:member", memberId);
    }
  }, []);

  const subscribe = useCallback(
    (event: RealtimeEventType, listener: RealtimeListener) => {
      let set = listenersRef.current.get(event);
      if (!set) {
        set = new Set();
        listenersRef.current.set(event, set);
      }
      set.add(listener);
      return () => {
        set?.delete(listener);
      };
    },
    []
  );

  return (
    <RealtimeContext.Provider
      value={{ isConnected, joinMemberRoom, subscribe }}
    >
      {children}
    </RealtimeContext.Provider>
  );
}

export function useRealtime() {
  return useContext(RealtimeContext);
}
