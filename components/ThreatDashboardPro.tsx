import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    AlertTriangle, Shield, ShieldAlert, ShieldCheck, Activity,
    Globe, Clock, TrendingUp, Filter, X, Eye, Ban, Pause, Play,
    Code, ChevronDown, ChevronUp
} from 'lucide-react';
import {
    AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer,
    PieChart, Pie, Cell, BarChart, Bar, LineChart, Line
} from 'recharts';
import { useThreats, ThreatEvent as ServerEvent } from '../hooks/useThreats';

// ============================================================================
// Types
// ============================================================================
type ThreatLevel = 'critical' | 'high' | 'medium' | 'low' | 'info';
type ThreatType = 'port_scan' | 'syn_flood' | 'brute_force' | 'data_exfil' | 'malware_sig' | 'suspicious' | 'normal';

interface ThreatEvent {
    id: number | string;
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
    hexDump?: string;
    rawBytes?: number[];
}

interface ThreatStats {
    total: number;
    critical: number;
    high: number;
    medium: number;
    low: number;
    blocked: number;
}

// ============================================================================
// Constants
// ============================================================================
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

// ============================================================================
// Hex Dump Utilities
// ============================================================================
const generateRandomBytes = (length: number): number[] => {
    return Array.from({ length }, () => Math.floor(Math.random() * 256));
};

const formatHexDump = (bytes: number[]): { hex: string; ascii: string }[] => {
    const lines: { hex: string; ascii: string }[] = [];
    for (let i = 0; i < bytes.length; i += 16) {
        const chunk = bytes.slice(i, i + 16);
        const hex = chunk.map(b => b.toString(16).padStart(2, '0')).join(' ');
        const ascii = chunk.map(b => (b >= 32 && b <= 126) ? String.fromCharCode(b) : '.').join('');
        lines.push({ hex: hex.padEnd(47, ' '), ascii });
    }
    return lines;
};

const parsePacketHeaders = (bytes: number[]): { field: string; value: string }[] => {
    if (bytes.length < 20) return [];
    
    // Simulate IP header parsing
    const version = (bytes[0] >> 4) & 0xf;
    const ihl = bytes[0] & 0xf;
    const ttl = bytes[8];
    const protocol = bytes[9];
    const srcIp = `${bytes[12]}.${bytes[13]}.${bytes[14]}.${bytes[15]}`;
    const dstIp = `${bytes[16]}.${bytes[17]}.${bytes[18]}.${bytes[19]}`;
    
    const headers = [
        { field: 'IP Version', value: `${version}` },
        { field: 'Header Length', value: `${ihl * 4} bytes` },
        { field: 'TTL', value: `${ttl}` },
        { field: 'Protocol', value: protocol === 6 ? 'TCP (6)' : protocol === 17 ? 'UDP (17)' : `${protocol}` },
        { field: 'Source IP', value: srcIp },
        { field: 'Destination IP', value: dstIp },
    ];
    
    // If TCP (protocol 6), parse TCP header
    if (protocol === 6 && bytes.length >= 40) {
        const srcPort = (bytes[20] << 8) | bytes[21];
        const dstPort = (bytes[22] << 8) | bytes[23];
        const seqNum = (bytes[24] << 24) | (bytes[25] << 16) | (bytes[26] << 8) | bytes[27];
        const flags = bytes[33];
        const flagStr = [
            flags & 0x01 ? 'FIN' : '',
            flags & 0x02 ? 'SYN' : '',
            flags & 0x04 ? 'RST' : '',
            flags & 0x08 ? 'PSH' : '',
            flags & 0x10 ? 'ACK' : '',
            flags & 0x20 ? 'URG' : '',
        ].filter(Boolean).join(', ') || 'None';
        
        headers.push(
            { field: 'Source Port', value: `${srcPort}` },
            { field: 'Dest Port', value: `${dstPort}` },
            { field: 'Sequence', value: `${seqNum}` },
            { field: 'TCP Flags', value: flagStr },
        );
    }
    
    return headers;
};

// ============================================================================
// Event Generator
// ============================================================================
const generateThreatEvent = (): ThreatEvent => {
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
    const isThreat = selectedType !== 'normal';
    
    const srcIp = isThreat
        ? `${Math.floor(Math.random() * 200) + 50}.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`
        : `192.168.${Math.floor(Math.random() * 5)}.${Math.floor(Math.random() * 255)}`;

    const rawBytes = generateRandomBytes(64);
    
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
        blocked: isThreat && Math.random() > 0.3,
        rawBytes,
        hexDump: rawBytes.map(b => b.toString(16).padStart(2, '0')).join(' '),
    };
};

// ============================================================================
// Animated Event Row Component
// ============================================================================
const EventRow: React.FC<{ 
    event: ThreatEvent; 
    selected: boolean; 
    onClick: () => void;
    isNew?: boolean;
}> = ({ event, selected, onClick, isNew }) => {
    const isThreat = event.threatType !== 'normal';

    return (
        <motion.div
            initial={isNew ? { opacity: 0, x: -50, scale: 0.95 } : false}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 50, scale: 0.95 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            layout
            onClick={onClick}
            className={`p-2 rounded-lg cursor-pointer transition-all text-xs font-mono ${
                selected ? 'bg-slate-700 ring-1 ring-cyan-500' : 'hover:bg-slate-800/50'
            } ${isThreat ? 'border-l-2' : ''}`}
            style={isThreat ? { borderLeftColor: THREAT_COLORS[event.threatLevel] } : undefined}
        >
            <div className="flex items-center gap-2">
                <span className="text-slate-500">{event.timestamp}</span>
                {isThreat ? (
                    <motion.div
                        initial={{ rotate: -20 }}
                        animate={{ rotate: 0 }}
                        transition={{ duration: 0.3 }}
                    >
                        <AlertTriangle className="w-3 h-3" style={{ color: THREAT_COLORS[event.threatLevel] }} />
                    </motion.div>
                ) : (
                    <ShieldCheck className="w-3 h-3 text-slate-600" />
                )}
                <span className={isThreat ? 'text-white' : 'text-slate-500'}>{event.srcIp}</span>
                <span className="text-slate-600">→</span>
                <span className="text-slate-400">{event.dstIp}:{event.dstPort}</span>
                {event.blocked && <Ban className="w-3 h-3 text-green-500 ml-auto" />}
            </div>
            {isThreat && (
                <motion.div 
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-1 text-[10px]" 
                    style={{ color: THREAT_COLORS[event.threatLevel] }}
                >
                    {event.description}
                </motion.div>
            )}
        </motion.div>
    );
};

// ============================================================================
// Hex Dump Viewer Component
// ============================================================================
const HexDumpViewer: React.FC<{ event: ThreatEvent }> = ({ event }) => {
    const [showHeaders, setShowHeaders] = useState(true);
    const bytes = event.rawBytes || [];
    const hexLines = formatHexDump(bytes);
    const headers = parsePacketHeaders(bytes);

    return (
        <div className="space-y-3">
            {/* Decoded Headers */}
            <div>
                <button 
                    onClick={() => setShowHeaders(!showHeaders)}
                    className="flex items-center gap-2 text-xs text-cyan-400 hover:text-cyan-300 mb-2"
                >
                    {showHeaders ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                    Decoded Headers
                </button>
                <AnimatePresence>
                    {showHeaders && (
                        <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="overflow-hidden"
                        >
                            <div className="bg-slate-900/50 rounded-lg p-3 border border-slate-700">
                                <div className="grid grid-cols-2 gap-1">
                                    {headers.map((h, i) => (
                                        <div key={i} className="flex justify-between text-[10px]">
                                            <span className="text-slate-500">{h.field}:</span>
                                            <span className="text-cyan-300 font-mono">{h.value}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            {/* Raw Hex Dump */}
            <div>
                <div className="flex items-center gap-2 text-xs text-purple-400 mb-2">
                    <Code className="w-3 h-3" /> Raw Hex Dump
                </div>
                <div className="bg-slate-950 rounded-lg p-3 border border-slate-700 font-mono text-[10px] overflow-x-auto">
                    <div className="text-slate-600 mb-1">
                        Offset    00 01 02 03 04 05 06 07 08 09 0A 0B 0C 0D 0E 0F   ASCII
                    </div>
                    {hexLines.map((line, i) => (
                        <div key={i} className="flex gap-4">
                            <span className="text-slate-600">{(i * 16).toString(16).padStart(8, '0')}</span>
                            <span className="text-green-400">{line.hex}</span>
                            <span className="text-yellow-400">{line.ascii}</span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

// ============================================================================
// Main Component
// ============================================================================
const ThreatDashboardPro: React.FC = () => {
    const { subscribeEvents, subscribeActivity } = useThreats();
    const [events, setEvents] = useState<ThreatEvent[]>([]);
    const [isMonitoring, setIsMonitoring] = useState(true);
    const [isPaused, setIsPaused] = useState(false);
    const [selectedEvent, setSelectedEvent] = useState<ThreatEvent | null>(null);
    const [filterLevel, setFilterLevel] = useState<ThreatLevel | 'all'>('all');
    const [timeSeriesData, setTimeSeriesData] = useState<{ time: string; threats: number; normal: number }[]>([]);
    const [newEventIds, setNewEventIds] = useState<Set<number | string>>(new Set());

    // Subscribe to Real Server Events
    useEffect(() => {
        if (!isMonitoring || isPaused) return;

        const unsubscribe = subscribeEvents((serverEvents: ServerEvent[]) => {
            const mappedEvents: ThreatEvent[] = serverEvents.map(evt => ({
                id: evt.id,
                timestamp: evt.timestamp.split('T')[1]?.slice(0, 8) || evt.timestamp,
                srcIp: evt.srcIp,
                dstIp: evt.dstIp,
                srcPort: evt.srcPort,
                dstPort: evt.dstPort,
                protocol: evt.protocol,
                threatType: (evt.type as ThreatType) || 'suspicious',
                threatLevel: (evt.severity.toLowerCase() as ThreatLevel) || 'info', 
                description: evt.description,
                country: 'Unknown', // Enhancer needed for GeoIP
                blocked: evt.severity === 'Critical',
                hexDump: evt.hexDump,
                // Simple byte reconstruction from hex if needed, or leave empty
                rawBytes: [], 
            }));
            
            // Highlight new events
            if (mappedEvents.length > 0 && events.length > 0 && mappedEvents[0].id !== events[0].id) {
                 setNewEventIds(prev => new Set([...prev, mappedEvents[0].id]));
                 setTimeout(() => {
                     setNewEventIds(prev => {
                         const next = new Set(prev);
                         next.delete(mappedEvents[0].id);
                         return next;
                     });
                 }, 500);
            }

            setEvents(mappedEvents);
        });

        const unsubscribeActivity = subscribeActivity((data) => {
             // Map activity data if needed, or just use it directly
             // The dashboard uses a specific format, we might need to adapt it
        });

        return () => {
            unsubscribe();
            unsubscribeActivity();
        };
    }, [isMonitoring, isPaused, subscribeEvents, subscribeActivity]);

    // Legacy generator disabled
    useEffect(() => {
        /* Legacy Mock generator removed */
    }, []);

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
    const stats: ThreatStats = useMemo(() => ({
        total: events.length,
        critical: events.filter(e => e.threatLevel === 'critical').length,
        high: events.filter(e => e.threatLevel === 'high').length,
        medium: events.filter(e => e.threatLevel === 'medium').length,
        low: events.filter(e => e.threatLevel === 'low').length,
        blocked: events.filter(e => e.blocked).length
    }), [events]);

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

    return (
        <div className="h-full flex flex-col gap-3 overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between p-3 bg-slate-800/80 rounded-lg border border-slate-700">
                <div className="flex items-center gap-4">
                    <motion.div 
                        className={`p-2 rounded-lg ${isMonitoring ? 'bg-red-500/20' : 'bg-slate-700'}`}
                        animate={isMonitoring ? { scale: [1, 1.1, 1] } : {}}
                        transition={{ repeat: Infinity, duration: 2 }}
                    >
                        <Shield className={`w-5 h-5 ${isMonitoring ? 'text-red-400' : 'text-slate-400'}`} />
                    </motion.div>
                    <div>
                        <h2 className="font-bold text-white">Threat Detection Engine</h2>
                        <p className="text-xs text-slate-500">
                            Real-time network security monitoring
                            {isPaused && <span className="text-yellow-400 ml-2">(PAUSED)</span>}
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    {/* Stats Pills with animation */}
                    <div className="hidden md:flex items-center gap-2">
                        <motion.div
                            key={stats.total}
                            initial={{ scale: 1.2 }}
                            animate={{ scale: 1 }}
                        >
                            <StatPill label="Events" value={stats.total} color="slate" />
                        </motion.div>
                        <motion.div
                            key={stats.critical}
                            initial={{ scale: 1.2 }}
                            animate={{ scale: 1 }}
                        >
                            <StatPill label="Critical" value={stats.critical} color="red" />
                        </motion.div>
                        <StatPill label="Blocked" value={stats.blocked} color="green" />
                    </div>

                    {/* Pause Button */}
                    {isMonitoring && (
                        <motion.button
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            onClick={() => setIsPaused(!isPaused)}
                            className={`flex items-center gap-2 px-3 py-2 rounded-lg font-semibold text-sm transition-all ${
                                isPaused 
                                    ? 'bg-yellow-600 hover:bg-yellow-500 text-white' 
                                    : 'bg-slate-700 hover:bg-slate-600 text-slate-300'
                            }`}
                        >
                            {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                            {isPaused ? 'Resume' : 'Pause'}
                        </motion.button>
                    )}

                    <button
                        onClick={() => { setEvents([]); setTimeSeriesData([]); }}
                        className="px-3 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-sm text-slate-300 transition-colors"
                    >
                        Clear
                    </button>
                    <button
                        onClick={() => setIsMonitoring(!isMonitoring)}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg font-semibold text-sm transition-all ${
                            isMonitoring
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
                {/* Event Feed with Framer Motion */}
                <div className="lg:col-span-2 bg-slate-900/80 border border-slate-700 rounded-lg flex flex-col overflow-hidden">
                    <div className="px-4 py-3 bg-slate-800/50 border-b border-slate-700 flex items-center justify-between">
                        <h3 className="font-semibold text-white text-sm flex items-center gap-2">
                            <Activity className="w-4 h-4 text-green-400" /> Live Event Feed
                            {isPaused && (
                                <motion.span 
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    className="text-yellow-400 text-xs"
                                >
                                    (Click event for details)
                                </motion.span>
                            )}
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
                        <AnimatePresence mode="popLayout">
                            {filteredEvents.slice(-50).reverse().map(event => (
                                <EventRow
                                    key={event.id}
                                    event={event}
                                    selected={selectedEvent?.id === event.id}
                                    onClick={() => setSelectedEvent(event)}
                                    isNew={newEventIds.has(event.id)}
                                />
                            ))}
                        </AnimatePresence>
                        {filteredEvents.length === 0 && (
                            <div className="flex items-center justify-center h-full text-slate-500 text-sm">
                                {isMonitoring ? 'Waiting for events...' : 'Start monitoring to capture events'}
                            </div>
                        )}
                    </div>
                </div>

                {/* Right Panel */}
                <div className="lg:col-span-2 grid grid-cols-1 gap-3 overflow-hidden">
                    {/* Threat Timeline with Line Chart */}
                    <div className="bg-slate-800/80 border border-slate-700 rounded-lg p-4">
                        <h3 className="font-semibold text-white text-sm mb-3 flex items-center gap-2">
                            <TrendingUp className="w-4 h-4 text-cyan-400" /> Threat Activity (Real-time)
                        </h3>
                        <div className="h-32">
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={timeSeriesData}>
                                    <XAxis dataKey="time" hide />
                                    <YAxis hide />
                                    <Tooltip
                                        contentStyle={{ backgroundColor: '#1e293b', border: 'none', fontSize: '11px' }}
                                    />
                                    <Line 
                                        type="monotone" 
                                        dataKey="threats" 
                                        stroke="#ef4444" 
                                        strokeWidth={2}
                                        dot={false}
                                        isAnimationActive={true}
                                    />
                                    <Line 
                                        type="monotone" 
                                        dataKey="normal" 
                                        stroke="#22c55e" 
                                        strokeWidth={2}
                                        dot={false}
                                        isAnimationActive={true}
                                    />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                        <div className="flex justify-center gap-4 mt-2 text-[10px]">
                            <span className="flex items-center gap-1">
                                <span className="w-2 h-2 bg-red-500 rounded-full"></span> Threats
                            </span>
                            <span className="flex items-center gap-1">
                                <span className="w-2 h-2 bg-green-500 rounded-full"></span> Normal
                            </span>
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
                                            isAnimationActive={true}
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

                    {/* Event Details with Hex Dump */}
                    <div className="bg-slate-800/80 border border-slate-700 rounded-lg p-4 flex-1 overflow-hidden">
                        <h3 className="font-semibold text-white text-sm mb-3 flex items-center gap-2">
                            <Eye className="w-4 h-4 text-purple-400" /> Packet Details
                        </h3>
                        {selectedEvent ? (
                            <motion.div 
                                key={selectedEvent.id}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="space-y-3 text-xs overflow-y-auto max-h-[300px]"
                            >
                                <div className="flex items-center gap-2 mb-3">
                                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                                        selectedEvent.blocked ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'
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
                                
                                <div className="grid grid-cols-2 gap-2">
                                    <DetailRow label="Timestamp" value={selectedEvent.timestamp} />
                                    <DetailRow label="Protocol" value={selectedEvent.protocol} />
                                    <DetailRow label="Source" value={`${selectedEvent.srcIp}:${selectedEvent.srcPort}`} />
                                    <DetailRow label="Destination" value={`${selectedEvent.dstIp}:${selectedEvent.dstPort}`} />
                                </div>
                                
                                <div className="text-slate-400 text-xs py-2 border-t border-slate-700">
                                    {selectedEvent.description}
                                </div>
                                
                                {/* Hex Dump Viewer */}
                                <HexDumpViewer event={selectedEvent} />
                            </motion.div>
                        ) : (
                            <div className="flex items-center justify-center h-full text-slate-500 text-xs">
                                {isPaused 
                                    ? 'Feed paused — click an event to inspect packet data'
                                    : 'Select an event to view packet details and hex dump'
                                }
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

// ============================================================================
// Helper Components
// ============================================================================
const DetailRow: React.FC<{ label: string; value: string }> = ({ label, value }) => (
    <div className="flex justify-between py-1">
        <span className="text-slate-500">{label}</span>
        <span className="text-white font-mono text-[10px]">{value}</span>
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

export default ThreatDashboardPro;
