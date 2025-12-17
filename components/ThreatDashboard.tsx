import React, { useState, useEffect, useMemo } from 'react';
import {
    AlertTriangle, Shield, ShieldAlert, ShieldCheck, Activity,
    Globe, Clock, TrendingUp, Filter, X, Eye, Ban
} from 'lucide-react';
import {
    AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer,
    PieChart, Pie, Cell, BarChart, Bar
} from 'recharts';

// Threat types
type ThreatLevel = 'critical' | 'high' | 'medium' | 'low' | 'info';
type ThreatType = 'port_scan' | 'syn_flood' | 'brute_force' | 'data_exfil' | 'malware_sig' | 'suspicious' | 'normal';

interface ThreatEvent {
    id: number;
    timestamp: string;
    srcIp: string;
    dstIp: string;
    srcPort: number;
    dstPort: number;
    protocol: string;
    threatType: ThreatType;
    threatLevel: ThreatLevel;
    description: string;
    country: string;
    blocked: boolean;
}

interface ThreatStats {
    total: number;
    critical: number;
    high: number;
    medium: number;
    low: number;
    blocked: number;
}

// Threat configurations
const THREAT_CONFIGS: Record<ThreatType, { level: ThreatLevel; description: string; weight: number }> = {
    port_scan: { level: 'high', description: 'Port Scanning Detected', weight: 0.08 },
    syn_flood: { level: 'critical', description: 'SYN Flood Attack', weight: 0.03 },
    brute_force: { level: 'high', description: 'Brute Force Attempt', weight: 0.06 },
    data_exfil: { level: 'critical', description: 'Data Exfiltration Suspected', weight: 0.02 },
    malware_sig: { level: 'critical', description: 'Malware Signature Match', weight: 0.02 },
    suspicious: { level: 'medium', description: 'Suspicious Activity', weight: 0.15 },
    normal: { level: 'info', description: 'Normal Traffic', weight: 0.64 }
};

const THREAT_COLORS: Record<ThreatLevel, string> = {
    critical: '#ef4444',
    high: '#f97316',
    medium: '#eab308',
    low: '#22c55e',
    info: '#64748b'
};

const COUNTRIES = ['United States', 'China', 'Russia', 'Germany', 'Brazil', 'India', 'Netherlands', 'United Kingdom', 'France', 'Unknown'];
const COUNTRY_CODES = ['US', 'CN', 'RU', 'DE', 'BR', 'IN', 'NL', 'GB', 'FR', '??'];

// Generate threat event
const generateThreatEvent = (): ThreatEvent => {
    // Weighted random selection for threat type
    const rand = Math.random();
    let cumulative = 0;
    let selectedType: ThreatType = 'normal';

    for (const [type, config] of Object.entries(THREAT_CONFIGS)) {
        cumulative += config.weight;
        if (rand < cumulative) {
            selectedType = type as ThreatType;
            break;
        }
    }

    const config = THREAT_CONFIGS[selectedType];
    const countryIdx = Math.floor(Math.random() * COUNTRIES.length);

    // More suspicious IPs for threats
    const isThreat = selectedType !== 'normal';
    const srcIp = isThreat
        ? `${Math.floor(Math.random() * 200) + 50}.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`
        : `192.168.${Math.floor(Math.random() * 5)}.${Math.floor(Math.random() * 255)}`;

    return {
        id: Date.now() + Math.random(),
        timestamp: new Date().toISOString().split('T')[1].slice(0, 12),
        srcIp,
        dstIp: `10.0.${Math.floor(Math.random() * 5)}.${Math.floor(Math.random() * 100)}`,
        srcPort: Math.floor(Math.random() * 60000) + 1024,
        dstPort: [22, 23, 80, 443, 3389, 445, 3306, 5432, 27017][Math.floor(Math.random() * 9)],
        protocol: ['TCP', 'UDP', 'ICMP'][Math.floor(Math.random() * 3)],
        threatType: selectedType,
        threatLevel: config.level,
        description: config.description,
        country: COUNTRIES[countryIdx],
        blocked: isThreat && Math.random() > 0.3 // 70% of threats are blocked
    };
};

const ThreatDashboard: React.FC = () => {
    const [events, setEvents] = useState<ThreatEvent[]>([]);
    const [isMonitoring, setIsMonitoring] = useState(false);
    const [selectedEvent, setSelectedEvent] = useState<ThreatEvent | null>(null);
    const [filterLevel, setFilterLevel] = useState<ThreatLevel | 'all'>('all');
    const [timeSeriesData, setTimeSeriesData] = useState<{ time: string; threats: number; normal: number }[]>([]);

    // Generate events
    useEffect(() => {
        let interval: ReturnType<typeof setInterval>;
        if (isMonitoring) {
            interval = setInterval(() => {
                const newEvent = generateThreatEvent();
                setEvents(prev => [...prev.slice(-199), newEvent]);
            }, 200 + Math.random() * 300);
        }
        return () => clearInterval(interval);
    }, [isMonitoring]);

    // Update time series
    useEffect(() => {
        let interval: ReturnType<typeof setInterval>;
        if (isMonitoring) {
            interval = setInterval(() => {
                const recentEvents = events.slice(-50);
                const threats = recentEvents.filter(e => e.threatType !== 'normal').length;
                const normal = recentEvents.filter(e => e.threatType === 'normal').length;

                setTimeSeriesData(prev => [...prev.slice(-29), {
                    time: new Date().toISOString().split('T')[1].slice(0, 8),
                    threats,
                    normal
                }]);
            }, 1000);
        }
        return () => clearInterval(interval);
    }, [isMonitoring, events]);

    // Statistics
    const stats: ThreatStats = useMemo(() => {
        return {
            total: events.length,
            critical: events.filter(e => e.threatLevel === 'critical').length,
            high: events.filter(e => e.threatLevel === 'high').length,
            medium: events.filter(e => e.threatLevel === 'medium').length,
            low: events.filter(e => e.threatLevel === 'low').length,
            blocked: events.filter(e => e.blocked).length
        };
    }, [events]);

    // Threat distribution
    const threatDistribution = useMemo(() => {
        const dist: Record<string, number> = {};
        events.filter(e => e.threatType !== 'normal').forEach(e => {
            dist[e.threatType] = (dist[e.threatType] || 0) + 1;
        });
        return Object.entries(dist).map(([name, value]) => ({
            name: name.replace('_', ' ').toUpperCase(),
            value
        }));
    }, [events]);

    // Country distribution
    const countryDistribution = useMemo(() => {
        const dist: Record<string, number> = {};
        events.filter(e => e.threatType !== 'normal').forEach(e => {
            dist[e.country] = (dist[e.country] || 0) + 1;
        });
        return Object.entries(dist)
            .map(([name, value]) => ({ name, value }))
            .sort((a, b) => b.value - a.value)
            .slice(0, 5);
    }, [events]);

    // Filtered events
    const filteredEvents = useMemo(() => {
        if (filterLevel === 'all') return events;
        return events.filter(e => e.threatLevel === filterLevel);
    }, [events, filterLevel]);

    const threatEvents = events.filter(e => e.threatType !== 'normal');

    return (
        <div className="h-full flex flex-col gap-3 overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between p-3 bg-slate-800/80 rounded-lg border border-slate-700">
                <div className="flex items-center gap-4">
                    <div className={`p-2 rounded-lg ${isMonitoring ? 'bg-red-500/20' : 'bg-slate-700'}`}>
                        <Shield className={`w-5 h-5 ${isMonitoring ? 'text-red-400 animate-pulse' : 'text-slate-400'}`} />
                    </div>
                    <div>
                        <h2 className="font-bold text-white">Threat Detection Engine</h2>
                        <p className="text-xs text-slate-500">Real-time network security monitoring</p>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    {/* Stats Pills */}
                    <div className="hidden md:flex items-center gap-2">
                        <StatPill label="Events" value={stats.total} color="slate" />
                        <StatPill label="Critical" value={stats.critical} color="red" />
                        <StatPill label="Blocked" value={stats.blocked} color="green" />
                    </div>

                    <button
                        onClick={() => { setEvents([]); setTimeSeriesData([]); }}
                        className="px-3 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-sm text-slate-300 transition-colors"
                    >
                        Clear
                    </button>
                    <button
                        onClick={() => setIsMonitoring(!isMonitoring)}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg font-semibold text-sm transition-all ${isMonitoring
                                ? 'bg-red-600 hover:bg-red-500 text-white shadow-lg shadow-red-500/20'
                                : 'bg-green-600 hover:bg-green-500 text-white shadow-lg shadow-green-500/20'
                            }`}
                    >
                        {isMonitoring ? 'Stop Monitoring' : 'Start Monitoring'}
                    </button>
                </div>
            </div>

            {/* Main Grid */}
            <div className="flex-1 grid grid-cols-1 lg:grid-cols-4 gap-3 min-h-0 overflow-hidden">
                {/* Event Feed */}
                <div className="lg:col-span-2 bg-slate-900/80 border border-slate-700 rounded-lg flex flex-col overflow-hidden">
                    <div className="px-4 py-3 bg-slate-800/50 border-b border-slate-700 flex items-center justify-between">
                        <h3 className="font-semibold text-white text-sm flex items-center gap-2">
                            <Activity className="w-4 h-4 text-green-400" /> Live Event Feed
                        </h3>
                        <select
                            value={filterLevel}
                            onChange={e => setFilterLevel(e.target.value as ThreatLevel | 'all')}
                            className="bg-slate-800 border border-slate-600 rounded px-2 py-1 text-xs text-slate-300"
                        >
                            <option value="all">All Events</option>
                            <option value="critical">Critical Only</option>
                            <option value="high">High & Above</option>
                            <option value="medium">Medium & Above</option>
                        </select>
                    </div>

                    <div className="flex-1 overflow-y-auto p-2 space-y-1">
                        {filteredEvents.slice(-50).reverse().map(event => (
                            <EventRow
                                key={event.id}
                                event={event}
                                selected={selectedEvent?.id === event.id}
                                onClick={() => setSelectedEvent(event)}
                            />
                        ))}
                        {filteredEvents.length === 0 && (
                            <div className="flex items-center justify-center h-full text-slate-500 text-sm">
                                {isMonitoring ? 'Waiting for events...' : 'Start monitoring to capture events'}
                            </div>
                        )}
                    </div>
                </div>

                {/* Right Panel */}
                <div className="lg:col-span-2 grid grid-cols-1 gap-3 overflow-hidden">
                    {/* Threat Timeline */}
                    <div className="bg-slate-800/80 border border-slate-700 rounded-lg p-4">
                        <h3 className="font-semibold text-white text-sm mb-3 flex items-center gap-2">
                            <TrendingUp className="w-4 h-4 text-cyan-400" /> Threat Activity
                        </h3>
                        <div className="h-32">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={timeSeriesData}>
                                    <defs>
                                        <linearGradient id="threatGradient" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                                            <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                                        </linearGradient>
                                        <linearGradient id="normalGradient" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                                            <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <XAxis dataKey="time" hide />
                                    <YAxis hide />
                                    <Tooltip
                                        contentStyle={{ backgroundColor: '#1e293b', border: 'none', fontSize: '11px' }}
                                    />
                                    <Area type="monotone" dataKey="threats" stroke="#ef4444" fill="url(#threatGradient)" strokeWidth={2} />
                                    <Area type="monotone" dataKey="normal" stroke="#22c55e" fill="url(#normalGradient)" strokeWidth={2} />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    {/* Stats Row */}
                    <div className="grid grid-cols-2 gap-3">
                        {/* Threat Types */}
                        <div className="bg-slate-800/80 border border-slate-700 rounded-lg p-4">
                            <h3 className="font-semibold text-white text-xs mb-2 flex items-center gap-2">
                                <ShieldAlert className="w-3 h-3 text-orange-400" /> Threat Types
                            </h3>
                            <div className="h-28">
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie
                                            data={threatDistribution}
                                            cx="50%"
                                            cy="50%"
                                            innerRadius={20}
                                            outerRadius={40}
                                            paddingAngle={2}
                                            dataKey="value"
                                        >
                                            {threatDistribution.map((_, index) => (
                                                <Cell key={`cell-${index}`} fill={['#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6'][index % 5]} />
                                            ))}
                                        </Pie>
                                        <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: 'none', fontSize: '10px' }} />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                        </div>

                        {/* Top Source Countries */}
                        <div className="bg-slate-800/80 border border-slate-700 rounded-lg p-4">
                            <h3 className="font-semibold text-white text-xs mb-2 flex items-center gap-2">
                                <Globe className="w-3 h-3 text-blue-400" /> Top Sources
                            </h3>
                            <div className="h-28">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={countryDistribution} layout="vertical">
                                        <XAxis type="number" hide />
                                        <YAxis type="category" dataKey="name" hide />
                                        <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: 'none', fontSize: '10px' }} />
                                        <Bar dataKey="value" fill="#3b82f6" radius={[0, 4, 4, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    </div>

                    {/* Event Details */}
                    <div className="bg-slate-800/80 border border-slate-700 rounded-lg p-4 flex-1 overflow-hidden">
                        <h3 className="font-semibold text-white text-sm mb-3 flex items-center gap-2">
                            <Eye className="w-4 h-4 text-purple-400" /> Event Details
                        </h3>
                        {selectedEvent ? (
                            <div className="space-y-2 text-xs overflow-y-auto">
                                <div className="flex items-center gap-2 mb-3">
                                    <span className={`px-2 py-1 rounded text-xs font-medium ${selectedEvent.blocked ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'
                                        }`}>
                                        {selectedEvent.blocked ? 'BLOCKED' : 'ALLOWED'}
                                    </span>
                                    <span className={`px-2 py-1 rounded text-xs font-medium`} style={{
                                        backgroundColor: `${THREAT_COLORS[selectedEvent.threatLevel]}20`,
                                        color: THREAT_COLORS[selectedEvent.threatLevel]
                                    }}>
                                        {selectedEvent.threatLevel.toUpperCase()}
                                    </span>
                                </div>
                                <DetailRow label="Timestamp" value={selectedEvent.timestamp} />
                                <DetailRow label="Description" value={selectedEvent.description} />
                                <DetailRow label="Source" value={`${selectedEvent.srcIp}:${selectedEvent.srcPort}`} />
                                <DetailRow label="Destination" value={`${selectedEvent.dstIp}:${selectedEvent.dstPort}`} />
                                <DetailRow label="Protocol" value={selectedEvent.protocol} />
                                <DetailRow label="Country" value={selectedEvent.country} />
                            </div>
                        ) : (
                            <div className="flex items-center justify-center h-full text-slate-500 text-xs">
                                Select an event to view details
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

// Helper Components
const EventRow: React.FC<{ event: ThreatEvent; selected: boolean; onClick: () => void }> = ({ event, selected, onClick }) => {
    const isThreat = event.threatType !== 'normal';

    return (
        <div
            onClick={onClick}
            className={`p-2 rounded-lg cursor-pointer transition-all text-xs font-mono ${selected ? 'bg-slate-700' : 'hover:bg-slate-800/50'
                } ${isThreat ? 'border-l-2' : ''}`}
            style={isThreat ? { borderLeftColor: THREAT_COLORS[event.threatLevel] } : undefined}
        >
            <div className="flex items-center gap-2">
                <span className="text-slate-500">{event.timestamp}</span>
                {isThreat ? (
                    <AlertTriangle className="w-3 h-3" style={{ color: THREAT_COLORS[event.threatLevel] }} />
                ) : (
                    <ShieldCheck className="w-3 h-3 text-slate-600" />
                )}
                <span className={isThreat ? 'text-white' : 'text-slate-500'}>{event.srcIp}</span>
                <span className="text-slate-600">→</span>
                <span className="text-slate-400">{event.dstIp}:{event.dstPort}</span>
                {event.blocked && <Ban className="w-3 h-3 text-green-500 ml-auto" />}
            </div>
            {isThreat && (
                <div className="mt-1 text-[10px]" style={{ color: THREAT_COLORS[event.threatLevel] }}>
                    {event.description}
                </div>
            )}
        </div>
    );
};

const DetailRow: React.FC<{ label: string; value: string }> = ({ label, value }) => (
    <div className="flex justify-between py-1 border-b border-slate-700/50">
        <span className="text-slate-500">{label}</span>
        <span className="text-white font-mono">{value}</span>
    </div>
);

const StatPill: React.FC<{ label: string; value: number; color: string }> = ({ label, value, color }) => {
    const colors: Record<string, string> = {
        red: 'bg-red-500/20 text-red-400',
        green: 'bg-green-500/20 text-green-400',
        slate: 'bg-slate-700 text-slate-300'
    };

    return (
        <div className={`px-3 py-1 rounded-full text-xs font-medium ${colors[color]}`}>
            {label}: {value}
        </div>
    );
};

export default ThreatDashboard;
