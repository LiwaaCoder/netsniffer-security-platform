import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { AppTab } from '../types';

interface SystemStats {
  cpu: number;
  memory: number;
  network: number;
}

interface AppState {
  isAuthenticated: boolean;
  setIsAuthenticated: (v: boolean) => void;
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  showShortcuts: boolean;
  setShowShortcuts: (v: boolean) => void;
  systemStats: SystemStats;
  setSystemStats: (stats: SystemStats) => void;
  threatCount: number;
  setThreatCount: (n: number) => void;
}

const AppContext = createContext<AppState | undefined>(undefined);

export const AppProvider = ({ children }: { children: ReactNode }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [activeTab, setActiveTab] = useState<AppTab>(AppTab.DASHBOARD);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [systemStats, setSystemStats] = useState<SystemStats>({ cpu: 0, memory: 0, network: 0 });
  const [threatCount, setThreatCount] = useState(2405);

  // Simulate system stats
  useEffect(() => {
    if (!isAuthenticated) return;
    const interval = setInterval(() => {
      setSystemStats({
        cpu: 15 + Math.random() * 30,
        memory: 45 + Math.random() * 20,
        network: Math.random() * 100
      });
      if (Math.random() > 0.95) {
        setSystemStats(prev => ({ ...prev, cpu: 85 + Math.random() * 10 }));
      }
    }, 2000);
    return () => clearInterval(interval);
  }, [isAuthenticated]);

  return (
    <AppContext.Provider value={{
      isAuthenticated, setIsAuthenticated,
      activeTab, setActiveTab,
      showShortcuts, setShowShortcuts,
      systemStats, setSystemStats,
      threatCount, setThreatCount
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppContext must be used within AppProvider');
  return ctx;
};
