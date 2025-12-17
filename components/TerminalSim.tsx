import React, { useEffect, useState, useRef, useMemo } from 'react';
import { PacketData, FilterOptions } from '../types';
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, AreaChart, Area
} from 'recharts';
import { Play, Square, Filter, X, Zap, Activity, Wifi, Globe } from 'lucide-react';

// Protocol colors for charts
const PROTOCOL_COLORS: Record<string, string> = {
  TCP: '#4ade80',
  UDP: '#60a5fa',
  ICMP: '#f472b6',
  DNS: '#fbbf24'
};

const FLAG_OPTIONS = ['SYN', 'ACK', 'PSH', 'FIN', 'RST', 'URG'];

// Generate realistic random packet data
const generatePacket = (): PacketData => {
  const protocols: ('TCP' | 'UDP' | 'ICMP' | 'DNS')[] = ['TCP', 'UDP', 'ICMP', 'DNS'];
  const protocolWeights = [0.6, 0.25, 0.1, 0.05]; // TCP most common

  // Weighted random selection
  const rand = Math.random();
  let protocol: 'TCP' | 'UDP' | 'ICMP' | 'DNS' = 'TCP';
  let cumulative = 0;
  for (let i = 0; i < protocols.length; i++) {
    cumulative += protocolWeights[i];
    if (rand < cumulative) {
      protocol = protocols[i];
      break;
    }
  }

  // Generate flags based on protocol
  let flags = '';
  if (protocol === 'TCP') {
    const flagCount = Math.floor(Math.random() * 2) + 1;
    const selectedFlags: string[] = [];
    for (let i = 0; i < flagCount; i++) {
      const flag = FLAG_OPTIONS[Math.floor(Math.random() * FLAG_OPTIONS.length)];
      if (!selectedFlags.includes(flag)) selectedFlags.push(flag);
    }
    flags = selectedFlags.join(' ');
  } else if (protocol === 'ICMP') {
    flags = ['Echo Request', 'Echo Reply', 'Destination Unreachable'][Math.floor(Math.random() * 3)];
  } else if (protocol === 'DNS') {
    flags = ['Query', 'Response'][Math.floor(Math.random() * 2)];
  }

  // Common ports
  const commonPorts = [80, 443, 22, 53, 8080, 3000, 5432, 6379, 27017];

  return {
    id: Date.now() + Math.random(),
    timestamp: new Date().toISOString().split('T')[1].slice(0, 12),
    srcIp: `192.168.${Math.floor(Math.random() * 3)}.${Math.floor(Math.random() * 255)}`,
    dstIp: `10.0.${Math.floor(Math.random() * 5)}.${Math.floor(Math.random() * 255)}`,
    srcPort: commonPorts[Math.floor(Math.random() * commonPorts.length)],
    dstPort: Math.floor(Math.random() * 60000) + 1024,
    protocol,
    size: Math.floor(Math.random() * 1400) + 64,
    flags,
    seqNum: Math.floor(Math.random() * 4294967295),
    ackNum: Math.floor(Math.random() * 4294967295),
    windowSize: [8192, 16384, 32768, 65535][Math.floor(Math.random() * 4)],
    ttl: [64, 128, 255][Math.floor(Math.random() * 3)]
  };
};

const TerminalSim: React.FC = () => {
  const [packets, setPackets] = useState<PacketData[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<FilterOptions>({
    protocol: 'ALL',
    ipFilter: '',
    portFilter: '',
    flagFilter: 'ALL'
  });
  const [packetRateHistory, setPacketRateHistory] = useState<{ time: string, rate: number }[]>([]);
  const [selectedPacket, setSelectedPacket] = useState<PacketData | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const packetCountRef = useRef(0);

  // Auto-scroll
  useEffect(() => {
    if (bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [packets]);

  // Packet generation
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (isRunning) {
      interval = setInterval(() => {
        const newPacket = generatePacket();
        setPackets(prev => [...prev.slice(-99), newPacket]); // Keep last 100
        packetCountRef.current++;
      }, 150 + Math.random() * 200); // Variable timing for realism
    }
    return () => clearInterval(interval);
  }, [isRunning]);

  // Packet rate tracker
  useEffect(() => {
    let rateInterval: ReturnType<typeof setInterval>;
    if (isRunning) {
      rateInterval = setInterval(() => {
        const currentCount = packetCountRef.current;
        setPacketRateHistory(prev => {
          const newEntry = {
            time: new Date().toISOString().split('T')[1].slice(0, 8),
            rate: currentCount - (prev.length > 0 ? prev[prev.length - 1].rate : 0)
          };
          return [...prev.slice(-19), { ...newEntry, rate: Math.max(0, (currentCount - (prev.reduce((a, b) => a + b.rate, 0))) / 1) }];
        });
      }, 1000);
    }
    return () => clearInterval(rateInterval);
  }, [isRunning]);

  // Filter packets
  const filteredPackets = useMemo(() => {
    return packets.filter(pkt => {
      if (filters.protocol !== 'ALL' && pkt.protocol !== filters.protocol) return false;
      if (filters.ipFilter && !pkt.srcIp.includes(filters.ipFilter) && !pkt.dstIp.includes(filters.ipFilter)) return false;
      if (filters.portFilter && pkt.srcPort.toString() !== filters.portFilter && pkt.dstPort.toString() !== filters.portFilter) return false;
      if (filters.flagFilter !== 'ALL' && !pkt.flags.includes(filters.flagFilter)) return false;
      return true;
    });
  }, [packets, filters]);

  // Protocol distribution for pie chart
  const protocolDistribution = useMemo(() => {
    const dist: Record<string, number> = { TCP: 0, UDP: 0, ICMP: 0, DNS: 0 };
    packets.forEach(pkt => dist[pkt.protocol]++);
    return Object.entries(dist)
      .filter(([_, value]) => value > 0)
      .map(([name, value]) => ({ name, value, color: PROTOCOL_COLORS[name] }));
  }, [packets]);

  // Statistics
  const stats = useMemo(() => {
    if (packets.length === 0) return { total: 0, avgSize: 0, totalBytes: 0, pps: 0 };
    const totalBytes = packets.reduce((a, b) => a + b.size, 0);
    return {
      total: packets.length,
      avgSize: Math.round(totalBytes / packets.length),
      totalBytes,
      pps: packetRateHistory.length > 0 ? packetRateHistory[packetRateHistory.length - 1]?.rate || 0 : 0
    };
  }, [packets, packetRateHistory]);

  const clearCapture = () => {
    setPackets([]);
    setPacketRateHistory([]);
    packetCountRef.current = 0;
    setSelectedPacket(null);
  };

  return (
    <div className="h-full flex flex-col gap-3 overflow-hidden">
      {/* Controls */}
      <div className="flex items-center justify-between p-3 bg-slate-800/80 rounded-lg border border-slate-700 backdrop-blur">
        <div className="flex items-center gap-4">
          <div className={`w-3 h-3 rounded-full ${isRunning ? 'bg-green-500 animate-pulse shadow-lg shadow-green-500/50' : 'bg-red-500'}`}></div>
          <h2 className="text-base font-bold text-white hidden sm:block">Live Packet Capture</h2>
          <div className="flex items-center gap-2 text-xs">
            <span className="px-2 py-1 bg-slate-700 rounded text-slate-300">{stats.total} packets</span>
            <span className="px-2 py-1 bg-slate-700 rounded text-slate-300">{(stats.totalBytes / 1024).toFixed(1)} KB</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`p-2 rounded transition-colors ${showFilters ? 'bg-green-600 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}
          >
            <Filter className="w-4 h-4" />
          </button>
          <button
            onClick={clearCapture}
            className="px-3 py-2 rounded bg-slate-700 hover:bg-slate-600 text-slate-300 text-sm font-medium transition-colors"
          >
            Clear
          </button>
          <button
            onClick={() => setIsRunning(!isRunning)}
            className={`flex items-center gap-2 px-4 py-2 rounded font-bold text-sm transition-all ${isRunning
                ? 'bg-red-600 hover:bg-red-700 text-white shadow-lg shadow-red-500/20'
                : 'bg-green-600 hover:bg-green-700 text-white shadow-lg shadow-green-500/20'
              }`}
          >
            {isRunning ? <Square className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {isRunning ? 'STOP' : 'START'}
          </button>
        </div>
      </div>

      {/* Filters Panel */}
      {showFilters && (
        <div className="p-3 bg-slate-800/60 rounded-lg border border-slate-700 flex flex-wrap items-center gap-3 animate-in slide-in-from-top-2">
          <div className="flex items-center gap-2">
            <label className="text-xs text-slate-400">Protocol:</label>
            <select
              value={filters.protocol}
              onChange={e => setFilters({ ...filters, protocol: e.target.value })}
              className="bg-slate-900 border border-slate-600 rounded px-2 py-1 text-sm text-white"
            >
              <option value="ALL">All</option>
              <option value="TCP">TCP</option>
              <option value="UDP">UDP</option>
              <option value="ICMP">ICMP</option>
              <option value="DNS">DNS</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs text-slate-400">IP:</label>
            <input
              type="text"
              placeholder="e.g. 192.168"
              value={filters.ipFilter}
              onChange={e => setFilters({ ...filters, ipFilter: e.target.value })}
              className="bg-slate-900 border border-slate-600 rounded px-2 py-1 text-sm text-white w-28"
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs text-slate-400">Port:</label>
            <input
              type="text"
              placeholder="e.g. 443"
              value={filters.portFilter}
              onChange={e => setFilters({ ...filters, portFilter: e.target.value })}
              className="bg-slate-900 border border-slate-600 rounded px-2 py-1 text-sm text-white w-20"
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs text-slate-400">Flag:</label>
            <select
              value={filters.flagFilter}
              onChange={e => setFilters({ ...filters, flagFilter: e.target.value })}
              className="bg-slate-900 border border-slate-600 rounded px-2 py-1 text-sm text-white"
            >
              <option value="ALL">All</option>
              {FLAG_OPTIONS.map(flag => <option key={flag} value={flag}>{flag}</option>)}
            </select>
          </div>
          <button
            onClick={() => setFilters({ protocol: 'ALL', ipFilter: '', portFilter: '', flagFilter: 'ALL' })}
            className="ml-auto text-xs text-slate-400 hover:text-white flex items-center gap-1"
          >
            <X className="w-3 h-3" /> Reset
          </button>
        </div>
      )}

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-4 gap-3 min-h-0 overflow-hidden">
        {/* Terminal Output */}
        <div className="lg:col-span-2 bg-black/90 border border-slate-700 rounded-lg flex flex-col overflow-hidden">
          <div className="px-3 py-2 bg-slate-900 border-b border-slate-800 flex items-center gap-2">
            <div className="flex gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full bg-red-500"></div>
              <div className="w-2.5 h-2.5 rounded-full bg-yellow-500"></div>
              <div className="w-2.5 h-2.5 rounded-full bg-green-500"></div>
            </div>
            <span className="text-xs text-slate-500 font-mono ml-2">root@nvidia-dev ~ sudo ./sniffer</span>
          </div>
          <div className="flex-1 overflow-y-auto p-3 font-mono text-xs leading-relaxed">
            {filteredPackets.length === 0 && !isRunning && (
              <div className="text-slate-500 flex items-center gap-2">
                <Wifi className="w-4 h-4" /> Waiting for capture... Press START to begin.
              </div>
            )}
            {filteredPackets.map((pkt) => (
              <div
                key={pkt.id}
                onClick={() => setSelectedPacket(pkt)}
                className={`py-1 cursor-pointer hover:bg-slate-800/50 rounded px-1 -mx-1 transition-colors ${selectedPacket?.id === pkt.id ? 'bg-slate-800' : ''
                  }`}
              >
                <span className="text-slate-500">[{pkt.timestamp}]</span>{' '}
                <span style={{ color: PROTOCOL_COLORS[pkt.protocol] }}>[{pkt.protocol}]</span>{' '}
                <span className="text-white">{pkt.srcIp}:{pkt.srcPort}</span>{' '}
                <span className="text-slate-600">→</span>{' '}
                <span className="text-white">{pkt.dstIp}:{pkt.dstPort}</span>{' '}
                {pkt.flags && <span className="text-purple-400">| {pkt.flags}</span>}{' '}
                <span className="text-slate-600">({pkt.size}B)</span>
              </div>
            ))}
            <div ref={bottomRef}></div>
          </div>
        </div>

        {/* Packet Details Panel */}
        <div className="bg-slate-800/80 border border-slate-700 rounded-lg p-3 flex flex-col overflow-hidden">
          <h3 className="text-xs font-bold text-slate-300 mb-3 uppercase tracking-wider flex items-center gap-2">
            <Globe className="w-3 h-3" /> Packet Details
          </h3>

          {selectedPacket ? (
            <div className="flex-1 overflow-y-auto space-y-2 text-xs">
              <DetailRow label="Time" value={selectedPacket.timestamp} />
              <DetailRow label="Protocol" value={selectedPacket.protocol} color={PROTOCOL_COLORS[selectedPacket.protocol]} />
              <div className="border-t border-slate-700 pt-2 mt-2">
                <div className="text-slate-500 mb-1">Source</div>
                <DetailRow label="IP" value={selectedPacket.srcIp} />
                <DetailRow label="Port" value={selectedPacket.srcPort.toString()} />
              </div>
              <div className="border-t border-slate-700 pt-2">
                <div className="text-slate-500 mb-1">Destination</div>
                <DetailRow label="IP" value={selectedPacket.dstIp} />
                <DetailRow label="Port" value={selectedPacket.dstPort.toString()} />
              </div>
              <div className="border-t border-slate-700 pt-2">
                <DetailRow label="Size" value={`${selectedPacket.size} bytes`} />
                <DetailRow label="TTL" value={selectedPacket.ttl.toString()} />
                <DetailRow label="Window" value={selectedPacket.windowSize.toString()} />
                <DetailRow label="Seq #" value={selectedPacket.seqNum.toString(16).toUpperCase()} mono />
                <DetailRow label="Ack #" value={selectedPacket.ackNum.toString(16).toUpperCase()} mono />
                {selectedPacket.flags && <DetailRow label="Flags" value={selectedPacket.flags} color="#c084fc" />}
              </div>
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center text-slate-500 text-xs">
              Click a packet to view details
            </div>
          )}
        </div>

        {/* Charts Panel */}
        <div className="bg-slate-800/80 border border-slate-700 rounded-lg p-3 flex flex-col overflow-hidden">
          <h3 className="text-xs font-bold text-slate-300 mb-2 uppercase tracking-wider flex items-center gap-2">
            <Activity className="w-3 h-3" /> Traffic Analysis
          </h3>

          {/* Protocol Distribution */}
          <div className="h-32 mb-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={protocolDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={25}
                  outerRadius={45}
                  paddingAngle={2}
                  dataKey="value"
                >
                  {protocolDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: '#1e293b', border: 'none', fontSize: '11px' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Protocol Legend */}
          <div className="flex flex-wrap gap-2 justify-center mb-3 text-[10px]">
            {Object.entries(PROTOCOL_COLORS).map(([proto, color]) => (
              <div key={proto} className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: color }}></div>
                <span className="text-slate-400">{proto}</span>
              </div>
            ))}
          </div>

          {/* Packet Size Over Time */}
          <div className="flex-1 min-h-[80px]">
            <div className="text-[10px] text-slate-500 mb-1">Packet Size (bytes)</div>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={filteredPackets.slice(-30)}>
                <defs>
                  <linearGradient id="sizeGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4ade80" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#4ade80" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="timestamp" hide />
                <YAxis hide domain={[0, 1500]} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1e293b', border: 'none', fontSize: '11px' }}
                  labelStyle={{ color: '#94a3b8' }}
                />
                <Area
                  type="monotone"
                  dataKey="size"
                  stroke="#4ade80"
                  strokeWidth={1.5}
                  fill="url(#sizeGradient)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Stats Summary */}
          <div className="grid grid-cols-2 gap-2 mt-3">
            <StatBox icon={<Zap className="w-3 h-3" />} label="Avg Size" value={`${stats.avgSize} B`} />
            <StatBox icon={<Activity className="w-3 h-3" />} label="Total" value={`${(stats.totalBytes / 1024).toFixed(1)} KB`} />
          </div>
        </div>
      </div>
    </div>
  );
};

// Helper Components
const DetailRow: React.FC<{ label: string; value: string; color?: string; mono?: boolean }> = ({ label, value, color, mono }) => (
  <div className="flex justify-between items-center py-0.5">
    <span className="text-slate-500">{label}</span>
    <span className={`text-white ${mono ? 'font-mono text-[10px]' : ''}`} style={color ? { color } : undefined}>
      {value}
    </span>
  </div>
);

const StatBox: React.FC<{ icon: React.ReactNode; label: string; value: string }> = ({ icon, label, value }) => (
  <div className="bg-slate-700/50 p-2 rounded flex flex-col">
    <div className="flex items-center gap-1 text-[10px] text-slate-400 mb-1">
      {icon} {label}
    </div>
    <div className="text-sm font-bold text-white">{value}</div>
  </div>
);

export default TerminalSim;