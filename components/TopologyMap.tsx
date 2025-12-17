import React, { useEffect, useState, useRef } from 'react';
import { Server, Shield, Globe, Database, Monitor, Smartphone, Router, Cloud, Lock } from 'lucide-react';

interface Node {
    id: string;
    type: 'internet' | 'firewall' | 'router' | 'server' | 'client' | 'database';
    x: number;
    y: number;
    label: string;
    status: 'normal' | 'warning' | 'critical';
}

interface Link {
    source: string;
    target: string;
    traffic: number; // 0-100
}

interface Particle {
    id: number;
    source: string;
    target: string;
    progress: number;
    speed: number;
    color: string;
}

const NODES: Node[] = [
    { id: 'internet', type: 'internet', x: 50, y: 50, label: 'Internet', status: 'normal' },
    { id: 'fw1', type: 'firewall', x: 50, y: 25, label: 'Edge Firewall', status: 'normal' },
    { id: 'router1', type: 'router', x: 50, y: 45, label: 'Core Router', status: 'normal' },
    { id: 'web_cluster', type: 'server', x: 30, y: 65, label: 'Web Cluster', status: 'normal' },
    { id: 'app_server', type: 'server', x: 50, y: 65, label: 'App Server', status: 'normal' },
    { id: 'db_cluster', type: 'database', x: 70, y: 65, label: 'DB Cluster', status: 'normal' },
    { id: 'office_lan', type: 'router', x: 20, y: 45, label: 'Office LAN', status: 'normal' },
    { id: 'client1', type: 'client', x: 10, y: 35, label: 'Workstations', status: 'normal' },
    { id: 'client2', type: 'client', x: 10, y: 55, label: 'Guest WiFi', status: 'warning' },
];

const LINKS: Link[] = [
    { source: 'internet', target: 'fw1', traffic: 80 },
    { source: 'fw1', target: 'router1', traffic: 80 },
    { source: 'router1', target: 'web_cluster', traffic: 50 },
    { source: 'router1', target: 'app_server', traffic: 40 },
    { source: 'app_server', target: 'db_cluster', traffic: 30 },
    { source: 'router1', target: 'office_lan', traffic: 30 },
    { source: 'office_lan', target: 'client1', traffic: 20 },
    { source: 'office_lan', target: 'client2', traffic: 10 },
    { source: 'web_cluster', target: 'app_server', traffic: 40 },
];

const TopologyMap: React.FC = () => {
    const [particles, setParticles] = useState<Particle[]>([]);
    const svgRef = useRef<SVGSVGElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const [dimensions, setDimensions] = useState({ width: 800, height: 600 });
    const [nodes, setNodes] = useState(NODES);

    // Resize handler
    useEffect(() => {
        const handleResize = () => {
            if (containerRef.current) {
                setDimensions({
                    width: containerRef.current.clientWidth,
                    height: containerRef.current.clientHeight
                });
            }
        };

        window.addEventListener('resize', handleResize);
        handleResize();
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    // Traffic simulation
    useEffect(() => {
        const interval = setInterval(() => {
            // Create new packets
            if (Math.random() > 0.3) {
                const link = LINKS[Math.floor(Math.random() * LINKS.length)];
                const isThreat = Math.random() > 0.9;

                setParticles(prev => [...prev, {
                    id: Date.now() + Math.random(),
                    source: link.source,
                    target: link.target,
                    progress: 0,
                    speed: 0.005 + Math.random() * 0.01,
                    color: isThreat ? '#ef4444' : (link.source === 'internet' || link.target === 'internet') ? '#3b82f6' : '#22c55e'
                }]);

                // Randomly update node status
                if (Math.random() > 0.95) {
                    setNodes(prev => prev.map(n => {
                        if (Math.random() > 0.8) {
                            const statuses: ('normal' | 'warning' | 'critical')[] = ['normal', 'warning', 'critical'];
                            return { ...n, status: statuses[Math.floor(Math.random() * statuses.length)] };
                        }
                        return n;
                    }));
                }
            }

            // Move particles
            setParticles(prev => prev
                .map(p => ({ ...p, progress: p.progress + p.speed }))
                .filter(p => p.progress < 1)
            );
        }, 50);

        return () => clearInterval(interval);
    }, []);

    const getNodePos = (node: Node) => ({
        x: (node.x / 100) * dimensions.width,
        y: (node.y / 100) * dimensions.height
    });

    const getNodeIcon = (type: string) => {
        switch (type) {
            case 'internet': return <Globe className="w-6 h-6" />;
            case 'firewall': return <Shield className="w-6 h-6" />;
            case 'router': return <Router className="w-6 h-6" />;
            case 'server': return <Server className="w-6 h-6" />;
            case 'database': return <Database className="w-6 h-6" />;
            case 'client': return <Monitor className="w-6 h-6" />;
            default: return <Cloud className="w-6 h-6" />;
        }
    };

    const getNodeColor = (status: string) => {
        switch (status) {
            case 'critical': return 'text-red-500 bg-red-500/10 border-red-500/50 shadow-red-500/20';
            case 'warning': return 'text-yellow-500 bg-yellow-500/10 border-yellow-500/50 shadow-yellow-500/20';
            case 'normal':
            default: return 'text-cyan-400 bg-cyan-500/10 border-cyan-500/50 shadow-cyan-500/20';
        }
    };

    return (
        <div ref={containerRef} className="h-full w-full bg-slate-900/50 rounded-xl border border-slate-800 relative overflow-hidden">
            <div className="absolute top-4 left-4 z-10 bg-slate-900/80 p-3 rounded-lg border border-slate-700 backdrop-blur-sm">
                <h3 className="text-white font-bold flex items-center gap-2">
                    <Globe className="w-4 h-4 text-blue-400" /> Network Topology
                </h3>
                <p className="text-xs text-slate-400 mt-1">Live traffic visualization</p>
                <div className="mt-3 space-y-2">
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                        <div className="w-2 h-2 rounded-full bg-blue-500"></div> External Traffic
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                        <div className="w-2 h-2 rounded-full bg-green-500"></div> Internal Traffic
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                        <div className="w-2 h-2 rounded-full bg-red-500"></div> Malicious Traffic
                    </div>
                </div>
            </div>

            <svg ref={svgRef} className="w-full h-full">
                <defs>
                    <filter id="glow">
                        <feGaussianBlur stdDeviation="2.5" result="coloredBlur" />
                        <feMerge>
                            <feMergeNode in="coloredBlur" />
                            <feMergeNode in="SourceGraphic" />
                        </feMerge>
                    </filter>
                </defs>

                {/* Links */}
                {LINKS.map((link, i) => {
                    const sourceNode = nodes.find(n => n.id === link.source);
                    const targetNode = nodes.find(n => n.id === link.target);
                    if (!sourceNode || !targetNode) return null;

                    const start = getNodePos(sourceNode);
                    const end = getNodePos(targetNode);

                    return (
                        <line
                            key={i}
                            x1={start.x}
                            y1={start.y}
                            x2={end.x}
                            y2={end.y}
                            stroke="#334155"
                            strokeWidth="2"
                        />
                    );
                })}

                {/* Particles */}
                {particles.map((p) => {
                    const sourceNode = nodes.find(n => n.id === p.source);
                    const targetNode = nodes.find(n => n.id === p.target);
                    if (!sourceNode || !targetNode) return null;

                    const start = getNodePos(sourceNode);
                    const end = getNodePos(targetNode);

                    const x = start.x + (end.x - start.x) * p.progress;
                    const y = start.y + (end.y - start.y) * p.progress;

                    return (
                        <circle
                            key={p.id}
                            cx={x}
                            cy={y}
                            r="3"
                            fill={p.color}
                            filter="url(#glow)"
                        />
                    );
                })}
            </svg>

            {/* HTML Nodes overlay for better styling/icons */}
            {nodes.map(node => {
                const pos = getNodePos(node);
                // Offset to center the HTML element
                const style = {
                    left: `${pos.x}px`,
                    top: `${pos.y}px`,
                    transform: 'translate(-50%, -50%)'
                };

                return (
                    <div
                        key={node.id}
                        className={`absolute p-3 rounded-xl border backdrop-blur-sm transition-all duration-500 ${getNodeColor(node.status)}`}
                        style={style}
                    >
                        {getNodeIcon(node.type)}
                        <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 whitespace-nowrap">
                            <span className="text-xs font-medium text-slate-300 bg-slate-900/80 px-2 py-0.5 rounded border border-slate-700">
                                {node.label}
                            </span>
                        </div>
                        {node.status !== 'normal' && (
                            <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full animate-ping"></div>
                        )}
                    </div>
                );
            })}
        </div>
    );
};

export default TopologyMap;
