import React, { useState, useEffect } from 'react';
import {
  Terminal, Code, Shield, Activity, Zap, Command,
  Cpu, Network, Server, Database, ChevronRight, BarChart3, Globe,
  Download, Bell, LogOut
} from 'lucide-react';
import CodeViewer from './components/CodeViewer';
import TerminalSim from './components/TerminalSim';
import ThreatDashboard from './components/ThreatDashboard';
import TopologyMap from './components/TopologyMap';
import AlertRulesEngine from './components/AlertRulesEngine';
import LoginScreen from './components/LoginScreen';
import { AppTab } from './types';

const App: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [activeTab, setActiveTab] = useState<AppTab>(AppTab.DASHBOARD);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [systemStats, setSystemStats] = useState({ cpu: 0, memory: 0, network: 0 });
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

  // Keyboard shortcuts
  useEffect(() => {
    if (!isAuthenticated) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.metaKey || e.ctrlKey) {
        switch (e.key) {
          case '1': e.preventDefault(); setActiveTab(AppTab.DASHBOARD); break;
          case '2': e.preventDefault(); setActiveTab(AppTab.SIMULATION); break;
          case '3': e.preventDefault(); setActiveTab(AppTab.THREATS); break;
          case '4': e.preventDefault(); setActiveTab(AppTab.TOPOLOGY); break;
          case '5': e.preventDefault(); setActiveTab(AppTab.ALERTS); break;
          case '6': e.preventDefault(); setActiveTab(AppTab.CODE); break;
          case 'k': e.preventDefault(); setShowShortcuts(prev => !prev); break;
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAuthenticated]);

  const handleExport = () => {
    const report = {
      timestamp: new Date().toISOString(),
      systemStats,
      activeTab
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `netsniffer_report_${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setActiveTab(AppTab.DASHBOARD);
  };

  if (!isAuthenticated) {
    return <LoginScreen onLogin={() => setIsAuthenticated(true)} />;
  }

  const renderContent = () => {
    switch (activeTab) {
      case AppTab.SIMULATION:
        return <div className="h-full animate-fade-in"><TerminalSim /></div>;
      case AppTab.THREATS:
        return <div className="h-full animate-fade-in"><ThreatDashboard /></div>;
      case AppTab.TOPOLOGY:
        return <div className="h-full p-4 animate-fade-in"><TopologyMap /></div>;
      case AppTab.ALERTS:
        return <div className="h-full animate-fade-in"><AlertRulesEngine systemStats={systemStats} threatCount={threatCount} /></div>;
      case AppTab.CODE:
        return <div className="h-full animate-fade-in"><CodeViewer /></div>;
      case AppTab.DASHBOARD:
      default:
        return (
          <div className="h-full overflow-y-auto p-6 animate-fade-in">
            {/* Hero Section */}
            <div className="mb-8 flex items-end justify-between">
              <div>
                <div className="inline-flex items-center gap-2 px-3 py-1 bg-cyan-500/10 border border-cyan-500/20 rounded-full text-cyan-400 text-xs font-medium mb-4">
                  <Zap className="w-3 h-3" /> Network Security Operations Center
                </div>
                <h1 className="text-4xl md:text-5xl font-bold text-white mb-3 leading-tight">
                  <span className="gradient-text">NetSniffer</span> Security Platform
                </h1>
                <p className="text-lg text-slate-400 max-w-2xl">
                  Real-time network traffic analysis, threat detection, and deep packet inspection for enterprise security.
                </p>
              </div>
              <button
                onClick={handleExport}
                className="hidden md:flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg border border-slate-700 transition-all text-sm mb-4"
              >
                <Download className="w-4 h-4" /> Export Report
              </button>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
              <QuickStat
                icon={<Cpu className="w-5 h-5" />}
                label="CPU Usage"
                value={`${systemStats.cpu.toFixed(1)}%`}
                color="cyan"
              />
              <QuickStat
                icon={<Database className="w-5 h-5" />}
                label="Memory"
                value={`${systemStats.memory.toFixed(1)}%`}
                color="purple"
              />
              <QuickStat
                icon={<Network className="w-5 h-5" />}
                label="Bandwidth"
                value={`${systemStats.network.toFixed(0)} Mbps`}
                color="green"
              />
              <QuickStat
                icon={<Shield className="w-5 h-5" />}
                label="Threats Blocked"
                value={threatCount.toLocaleString()}
                color="red"
                subtitle="Today"
              />
            </div>

            {/* Feature Cards */}
            <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-green-400" /> Capabilities
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              <FeatureCard
                icon={<Terminal className="w-5 h-5" />}
                title="Packet Capture"
                description="High-performance packet capture with real-time protocol analysis."
                onClick={() => setActiveTab(AppTab.SIMULATION)}
                color="green"
              />
              <FeatureCard
                icon={<Shield className="w-5 h-5" />}
                title="Threat Detection"
                description="AI-powered threat detection engine identifying scans and DDoS."
                onClick={() => setActiveTab(AppTab.THREATS)}
                color="red"
              />
              <FeatureCard
                icon={<Globe className="w-5 h-5" />}
                title="Network Topology"
                description="Interactive visualization of network infrastructure and traffic flow."
                onClick={() => setActiveTab(AppTab.TOPOLOGY)}
                color="blue"
              />
              <FeatureCard
                icon={<Bell className="w-5 h-5" />}
                title="Alert Rules"
                description="Configure custom triggers and thresholds for system alerts."
                onClick={() => setActiveTab(AppTab.ALERTS)}
                color="purple"
              />
            </div>

            {/* Technical Specs */}
            <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <Server className="w-5 h-5 text-purple-400" /> Technical Architecture
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-slate-900/80 p-5 rounded-xl border border-slate-800">
                <h3 className="font-semibold text-white mb-3">Capture Engine</h3>
                <ul className="space-y-2 text-sm text-slate-400">
                  <TechItem>AF_PACKET raw socket interface</TechItem>
                  <TechItem>Zero-copy packet acquisition (TPACKET_V3)</TechItem>
                  <TechItem>Multi-queue NIC support</TechItem>
                  <TechItem>BPF filtering for efficiency</TechItem>
                </ul>
              </div>
              <div className="bg-slate-900/80 p-5 rounded-xl border border-slate-800">
                <h3 className="font-semibold text-white mb-3">Analysis Pipeline</h3>
                <ul className="space-y-2 text-sm text-slate-400">
                  <TechItem>Deep packet inspection (L2-L7)</TechItem>
                  <TechItem>Protocol fingerprinting</TechItem>
                  <TechItem>Flow reconstruction</TechItem>
                  <TechItem>Signature-based threat detection</TechItem>
                </ul>
              </div>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="flex h-screen bg-slate-950 text-slate-200 font-sans selection:bg-green-500/30">
      {/* Keyboard Shortcuts Modal */}
      {showShortcuts && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center animate-fade-in" onClick={() => setShowShortcuts(false)}>
          <div className="bg-slate-900 border border-slate-700 rounded-xl p-6 max-w-sm w-full mx-4 shadow-2xl" onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
              <Command className="w-5 h-5 text-green-400" /> Keyboard Shortcuts
            </h3>
            <div className="space-y-3">
              <ShortcutRow keys={['⌘', '1']} description="Dashboard" />
              <ShortcutRow keys={['⌘', '2']} description="Packet Capture" />
              <ShortcutRow keys={['⌘', '3']} description="Threat Detection" />
              <ShortcutRow keys={['⌘', '4']} description="Network Topology" />
              <ShortcutRow keys={['⌘', '5']} description="Alert Rules" />
              <ShortcutRow keys={['⌘', '6']} description="Source Code" />
              <div className="border-t border-slate-700 pt-3">
                <ShortcutRow keys={['⌘', 'K']} description="Toggle this menu" />
              </div>
            </div>
            <button
              onClick={() => setShowShortcuts(false)}
              className="w-full mt-6 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-sm text-slate-300 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Sidebar Navigation */}
      <div className="w-20 md:w-64 flex flex-col border-r border-slate-800/80 bg-slate-900/50 backdrop-blur-sm">
        <div className="p-5 flex items-center gap-3 border-b border-slate-800/80">
          <div className="w-10 h-10 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-xl flex items-center justify-center shrink-0 shadow-lg shadow-cyan-500/20 animate-glow">
            <Shield className="text-white w-5 h-5" />
          </div>
          <div className="hidden md:block">
            <span className="font-bold text-lg tracking-tight text-white">NetSniffer</span>
            <div className="text-[10px] text-slate-500">Security Platform</div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          <SidebarItem
            icon={<Activity className="w-5 h-5" />}
            label="Dashboard"
            shortcut="⌘1"
            active={activeTab === AppTab.DASHBOARD}
            onClick={() => setActiveTab(AppTab.DASHBOARD)}
          />
          <SidebarItem
            icon={<Terminal className="w-5 h-5" />}
            label="Packet Capture"
            shortcut="⌘2"
            active={activeTab === AppTab.SIMULATION}
            onClick={() => setActiveTab(AppTab.SIMULATION)}
          />
          <SidebarItem
            icon={<Shield className="w-5 h-5" />}
            label="Threat Detection"
            shortcut="⌘3"
            active={activeTab === AppTab.THREATS}
            onClick={() => setActiveTab(AppTab.THREATS)}
            isAlert
          />
          <SidebarItem
            icon={<Globe className="w-5 h-5" />}
            label="Topology Map"
            shortcut="⌘4"
            active={activeTab === AppTab.TOPOLOGY}
            onClick={() => setActiveTab(AppTab.TOPOLOGY)}
          />
          <SidebarItem
            icon={<Bell className="w-5 h-5" />}
            label="Alert Rules"
            shortcut="⌘5"
            active={activeTab === AppTab.ALERTS}
            onClick={() => setActiveTab(AppTab.ALERTS)}
          />
          <div className="pt-2 mt-2 border-t border-slate-800">
            <SidebarItem
              icon={<Code className="w-5 h-5" />}
              label="Source Code"
              shortcut="⌘6"
              active={activeTab === AppTab.CODE}
              onClick={() => setActiveTab(AppTab.CODE)}
            />
          </div>
        </nav>

        {/* User / Logout */}
        <div className="p-3">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-400 hover:bg-slate-800/80 hover:text-white transition-all group"
          >
            <div className="p-1.5 rounded-lg bg-slate-800 text-slate-500 group-hover:bg-slate-700 group-hover:text-red-400 transition-colors">
              <LogOut className="w-5 h-5" />
            </div>
            <span className="hidden md:block font-medium text-sm">Logout</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 bg-slate-950 relative overflow-hidden flex flex-col">
        <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/[0.02] via-transparent to-purple-500/[0.02] pointer-events-none"></div>

        <header className="h-14 border-b border-slate-800/80 flex items-center px-6 glass relative z-10">
          <div className="flex items-center gap-3">
            <div className={`w-2 h-2 rounded-full ${activeTab === AppTab.THREATS ? 'bg-red-500 animate-pulse' :
                activeTab === AppTab.ALERTS ? 'bg-yellow-500 animate-pulse' :
                  activeTab === AppTab.SIMULATION ? 'bg-green-500 animate-pulse' :
                    activeTab === AppTab.TOPOLOGY ? 'bg-blue-500 animate-pulse' : 'bg-cyan-500'
              }`}></div>
            <h2 className="text-base font-medium text-slate-100">
              {activeTab === AppTab.DASHBOARD && "Security Dashboard"}
              {activeTab === AppTab.SIMULATION && "Packet Capture Engine"}
              {activeTab === AppTab.THREATS && "Threat Detection Center"}
              {activeTab === AppTab.TOPOLOGY && "Network Topology"}
              {activeTab === AppTab.ALERTS && "Alert Rules Engine"}
              {activeTab === AppTab.CODE && "Implementation Details"}
            </h2>
          </div>
          <div className="ml-auto flex items-center gap-3">
            <button
              onClick={() => setShowShortcuts(true)}
              className="hidden md:flex items-center gap-2 text-xs text-slate-500 hover:text-slate-300 transition-colors"
            >
              <Command className="w-3 h-3" /> Shortcuts
            </button>
            <div className="flex items-center gap-2 text-xs text-slate-500 bg-slate-900/80 px-3 py-1.5 rounded-full border border-slate-800">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
              Online
            </div>
          </div>
        </header>
        <div className="flex-1 p-4 overflow-hidden relative z-10">
          {renderContent()}
        </div>
      </main>
    </div>
  );
};

// Component: Quick Stat
const QuickStat: React.FC<{ icon: React.ReactNode; label: string; value: string; color: string; subtitle?: string }> =
  ({ icon, label, value, color, subtitle }) => {
    const colors: Record<string, string> = {
      cyan: 'from-cyan-500/20 to-cyan-500/5 text-cyan-400',
      purple: 'from-purple-500/20 to-purple-500/5 text-purple-400',
      green: 'from-green-500/20 to-green-500/5 text-green-400',
      red: 'from-red-500/20 to-red-500/5 text-red-400',
      blue: 'from-blue-500/20 to-blue-500/5 text-blue-400',
    };

    return (
      <div className={`bg-gradient-to-br ${colors[color]} p-4 rounded-xl border border-slate-800`}>
        <div className="flex items-center gap-2 mb-2">
          {icon}
          <span className="text-xs text-slate-400">{label}</span>
        </div>
        <div className="text-2xl font-bold text-white">{value}</div>
        {subtitle && <div className="text-[10px] text-slate-500 mt-1">{subtitle}</div>}
      </div>
    );
  };

// Component: Feature Card
const FeatureCard: React.FC<{ icon: React.ReactNode; title: string; description: string; onClick: () => void; color: string }> =
  ({ icon, title, description, onClick, color }) => {
    const colors: Record<string, string> = {
      green: 'hover:border-green-500/30 group-hover:bg-green-500/20 group-hover:text-green-400',
      red: 'hover:border-red-500/30 group-hover:bg-red-500/20 group-hover:text-red-400',
      cyan: 'hover:border-cyan-500/30 group-hover:bg-cyan-500/20 group-hover:text-cyan-400',
      blue: 'hover:border-blue-500/30 group-hover:bg-blue-500/20 group-hover:text-blue-400',
      purple: 'hover:border-purple-500/30 group-hover:bg-purple-500/20 group-hover:text-purple-400',
    };

    return (
      <div
        onClick={onClick}
        className={`group bg-slate-900/80 p-5 rounded-xl border border-slate-800 ${colors[color].split(' ')[0]} transition-all cursor-pointer hover-glow`}
      >
        <div className={`p-2 bg-slate-800 rounded-lg w-fit mb-3 transition-all ${colors[color].split(' ').slice(1).join(' ')}`}>
          {icon}
        </div>
        <h3 className="font-semibold text-white mb-2 flex items-center gap-2">
          {title}
          <ChevronRight className="w-4 h-4 text-slate-600 group-hover:translate-x-1 transition-transform" />
        </h3>
        <p className="text-sm text-slate-400">{description}</p>
      </div>
    );
  };

// Component: Tech Item
const TechItem: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <li className="flex items-center gap-2">
    <div className="w-1 h-1 rounded-full bg-green-400"></div>
    {children}
  </li>
);

// Component: Mini Bar
const MiniBar: React.FC<{ label: string; value: number; color: string }> = ({ label, value, color }) => {
  const colors: Record<string, string> = {
    cyan: 'bg-cyan-500',
    purple: 'bg-purple-500',
  };

  return (
    <div className="flex items-center gap-2 text-[10px]">
      <span className="text-slate-500 w-8">{label}</span>
      <div className="flex-1 h-1.5 bg-slate-700 rounded-full overflow-hidden">
        <div className={`h-full ${colors[color]} rounded-full transition-all`} style={{ width: `${value}%` }}></div>
      </div>
      <span className="text-slate-400 w-8 text-right">{value.toFixed(0)}%</span>
    </div>
  );
};

// Component: Shortcut Row
const ShortcutRow: React.FC<{ keys: string[]; description: string }> = ({ keys, description }) => (
  <div className="flex items-center justify-between">
    <span className="text-sm text-slate-400">{description}</span>
    <div className="flex items-center gap-1">
      {keys.map((key, i) => (
        <kbd key={i} className="px-2 py-1 bg-slate-800 rounded text-xs font-mono text-slate-300 border border-slate-700">
          {key}
        </kbd>
      ))}
    </div>
  </div>
);

// Component: Sidebar Item
interface SidebarItemProps {
  icon: React.ReactNode;
  label: string;
  shortcut?: string;
  active: boolean;
  onClick: () => void;
  isAlert?: boolean;
}

const SidebarItem: React.FC<SidebarItemProps> = ({ icon, label, shortcut, active, onClick, isAlert }) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all group ${active
        ? isAlert
          ? 'bg-red-500/10 text-red-400 shadow-lg shadow-red-500/5'
          : 'bg-cyan-500/10 text-cyan-400 shadow-lg shadow-cyan-500/5'
        : 'text-slate-400 hover:bg-slate-800/80 hover:text-white'
      }`}
  >
    <div className={`p-1.5 rounded-lg transition-colors ${active
        ? isAlert
          ? 'bg-red-500/20 text-red-400'
          : 'bg-cyan-500/20 text-cyan-400'
        : 'bg-slate-800 text-slate-500 group-hover:bg-slate-700 group-hover:text-slate-300'
      }`}>
      {icon}
    </div>
    <span className="hidden md:block font-medium text-sm flex-1 text-left">{label}</span>
    {shortcut && (
      <span className="hidden md:block text-[10px] text-slate-600 font-mono">{shortcut}</span>
    )}
    {active && (
      <div className={`hidden md:block w-1.5 h-1.5 rounded-full ${isAlert ? 'bg-red-400' : 'bg-cyan-400'}`}></div>
    )}
  </button>
);

export default App;
