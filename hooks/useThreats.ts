import { useEffect, useCallback, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAppContext } from '../context/AppContext';

// ============================================================================
// Types
// ============================================================================
export interface ThreatEvent {
  id: string;
  type: string;
  severity: 'Critical' | 'Warning' | 'Info';
  srcIp: string;
  dstIp: string;
  srcPort: number;
  dstPort: number;
  protocol: string;
  description: string;
  timestamp: string;
  hexDump?: string;
}

export interface ThreatStats {
  threatCount: number;
  todayCount: number;
  criticalCount: number;
  warningCount: number;
  infoCount: number;
}

export interface ActivityPoint {
  time: string;
  timestamp: string;
  threats: number;
}

// ============================================================================
// Hook
// ============================================================================
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:4000';

export function useThreats() {
  const socketRef = useRef<Socket | null>(null);
  const { setThreatCount } = useAppContext();

  // Local state for events and activity (could also move to context)
  const eventsRef = useRef<ThreatEvent[]>([]);
  const activityRef = useRef<ActivityPoint[]>([]);
  const listenersRef = useRef<Set<(events: ThreatEvent[]) => void>>(new Set());
  const activityListenersRef = useRef<Set<(data: ActivityPoint[]) => void>>(new Set());

  // Notify all subscribers
  const notifyEventListeners = useCallback(() => {
    listenersRef.current.forEach(fn => fn([...eventsRef.current]));
  }, []);

  const notifyActivityListeners = useCallback(() => {
    activityListenersRef.current.forEach(fn => fn([...activityRef.current]));
  }, []);

  // Connect to WebSocket
  useEffect(() => {
    const socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('🔌 Connected to threat server');
    });

    socket.on('disconnect', () => {
      console.log('🔌 Disconnected from threat server');
    });

    // Initial state from server
    socket.on('init', (data: { stats: ThreatStats; recentEvents: ThreatEvent[]; activityData: ActivityPoint[] }) => {
      setThreatCount(data.stats.threatCount);
      eventsRef.current = data.recentEvents;
      activityRef.current = data.activityData;
      notifyEventListeners();
      notifyActivityListeners();
    });

    // Real-time threat event
    socket.on('threat-event', (event: ThreatEvent) => {
      eventsRef.current = [event, ...eventsRef.current.slice(0, 99)];
      notifyEventListeners();
    });

    // Stats update
    socket.on('stats-update', (stats: ThreatStats) => {
      setThreatCount(stats.threatCount);
    });

    // Activity chart update
    socket.on('activity-update', (point: ActivityPoint) => {
      activityRef.current = [...activityRef.current.slice(-59), point];
      notifyActivityListeners();
    });

    return () => {
      socket.disconnect();
    };
  }, [setThreatCount, notifyEventListeners, notifyActivityListeners]);

  // Subscribe to events
  const subscribeEvents = useCallback((callback: (events: ThreatEvent[]) => void) => {
    listenersRef.current.add(callback);
    // Immediately call with current data
    callback([...eventsRef.current]);
    return () => {
      listenersRef.current.delete(callback);
    };
  }, []);

  // Subscribe to activity data
  const subscribeActivity = useCallback((callback: (data: ActivityPoint[]) => void) => {
    activityListenersRef.current.add(callback);
    callback([...activityRef.current]);
    return () => {
      activityListenersRef.current.delete(callback);
    };
  }, []);

  // Get current events (snapshot)
  const getEvents = useCallback(() => [...eventsRef.current], []);
  const getActivity = useCallback(() => [...activityRef.current], []);

  return {
    subscribeEvents,
    subscribeActivity,
    getEvents,
    getActivity,
    isConnected: socketRef.current?.connected ?? false,
  };
}

export default useThreats;
