import React, { useState, useEffect } from 'react';
import { Bell, Plus, Trash2, AlertTriangle, CheckCircle, Sliders, Zap } from 'lucide-react';

export interface AlertRule {
    id: string;
    name: string;
    metric: 'cpu' | 'memory' | 'bandwidth' | 'threats';
    condition: 'gt' | 'lt';
    threshold: number;
    severity: 'critical' | 'warning' | 'info';
    enabled: boolean;
    lastTriggered?: string;
}

interface AlertRulesProps {
    systemStats: { cpu: number; memory: number; network: number };
    threatCount: number;
}

const DEFAULT_RULES: AlertRule[] = [
    { id: '1', name: 'High CPU Usage', metric: 'cpu', condition: 'gt', threshold: 80, severity: 'warning', enabled: true },
    { id: '2', name: 'Critical Memory Load', metric: 'memory', condition: 'gt', threshold: 90, severity: 'critical', enabled: true },
    { id: '3', name: 'Bandwidth Spike', metric: 'bandwidth', condition: 'gt', threshold: 100, severity: 'info', enabled: false },
    { id: '4', name: 'Safety Threshold', metric: 'threats', condition: 'gt', threshold: 10, severity: 'critical', enabled: true },
];

const AlertRulesEngine: React.FC<AlertRulesProps> = ({ systemStats, threatCount }) => {
    const [rules, setRules] = useState<AlertRule[]>(DEFAULT_RULES);
    const [activeAlerts, setActiveAlerts] = useState<{ ruleId: string; message: string; timestamp: string }[]>([]);
    const [showAddModal, setShowAddModal] = useState(false);

    // New rule state
    const [newRule, setNewRule] = useState<Omit<AlertRule, 'id' | 'enabled'>>({
        name: '',
        metric: 'cpu',
        condition: 'gt',
        threshold: 50,
        severity: 'warning'
    });

    // Check rules against stats
    useEffect(() => {
        const checkRules = () => {
            const currentStats = {
                cpu: systemStats.cpu,
                memory: systemStats.memory,
                bandwidth: systemStats.network,
                threats: threatCount // This would be a real count in a full app
            };

            rules.forEach(rule => {
                if (!rule.enabled) return;

                const value = currentStats[rule.metric];
                const isTriggered = rule.condition === 'gt' ? value > rule.threshold : value < rule.threshold;

                if (isTriggered) {
                    // Check if already active to avoid spam
                    setActiveAlerts(prev => {
                        if (prev.find(a => a.ruleId === rule.id)) return prev;

                        // Trigger new alert
                        const now = new Date().toLocaleTimeString();
                        setRules(currentRules => currentRules.map(r =>
                            r.id === rule.id ? { ...r, lastTriggered: now } : r
                        ));

                        return [...prev, {
                            ruleId: rule.id,
                            message: `${rule.name}: ${rule.metric.toUpperCase()} is ${value.toFixed(0)} (Threshold: ${rule.threshold})`,
                            timestamp: now
                        }];
                    });
                } else {
                    // Clear alert if condition no longer met
                    setActiveAlerts(prev => prev.filter(a => a.ruleId !== rule.id));
                }
            });
        };

        const interval = setInterval(checkRules, 1000);
        return () => clearInterval(interval);
    }, [systemStats, threatCount, rules]);

    const handleAddRule = () => {
        if (!newRule.name) return;
        setRules(prev => [...prev, { ...newRule, id: Date.now().toString(), enabled: true }]);
        setShowAddModal(false);
        setNewRule({ name: '', metric: 'cpu', condition: 'gt', threshold: 50, severity: 'warning' });
    };

    const handleDeleteRule = (id: string) => {
        setRules(prev => prev.filter(r => r.id !== id));
        setActiveAlerts(prev => prev.filter(a => a.ruleId !== id));
    };

    const toggleRule = (id: string) => {
        setRules(prev => prev.map(r => r.id === id ? { ...r, enabled: !r.enabled } : r));
    };

    return (
        <div className="h-full flex flex-col md:flex-row gap-4 p-4 animate-fade-in">
            {/* Rules Configuration */}
            <div className="flex-1 bg-slate-900/80 border border-slate-700 rounded-xl p-6 overflow-y-auto">
                <div className="flex items-center justify-between mb-6">
                    <div>
                        <h2 className="text-xl font-bold text-white flex items-center gap-2">
                            <Sliders className="w-5 h-5 text-cyan-400" /> Alert Rules
                        </h2>
                        <p className="text-sm text-slate-400">Configure thresholds for automated monitoring alerts</p>
                    </div>
                    <button
                        onClick={() => setShowAddModal(true)}
                        className="flex items-center gap-2 bg-green-600 hover:bg-green-500 text-white px-4 py-2 rounded-lg transition-all text-sm font-medium"
                    >
                        <Plus className="w-4 h-4" /> Add Rule
                    </button>
                </div>

                <div className="space-y-3">
                    {rules.map(rule => (
                        <div key={rule.id} className="bg-slate-800/50 border border-slate-700 rounded-lg p-4 flex items-center justify-between group hover:border-slate-600 transition-all">
                            <div className="flex items-center gap-4">
                                <div onClick={() => toggleRule(rule.id)} className={`w-10 h-6 rounded-full p-1 cursor-pointer transition-colors ${rule.enabled ? 'bg-green-500' : 'bg-slate-700'}`}>
                                    <div className={`w-4 h-4 rounded-full bg-white shadow-sm transition-transform ${rule.enabled ? 'translate-x-4' : 'translate-x-0'}`} />
                                </div>
                                <div>
                                    <div className="font-medium text-slate-200 flex items-center gap-2">
                                        {rule.name}
                                        {rule.lastTriggered && rule.enabled && (
                                            <span className="text-[10px] bg-red-500/20 text-red-400 px-1.5 py-0.5 rounded border border-red-500/30">
                                                Triggered {rule.lastTriggered}
                                            </span>
                                        )}
                                    </div>
                                    <div className="text-xs text-slate-500 mt-1">
                                        If <span className="text-cyan-400 font-mono">{rule.metric}</span> is {rule.condition === 'gt' ? '>' : '<'} <span className="text-white font-mono">{rule.threshold}</span>
                                    </div>
                                </div>
                            </div>

                            <div className="flex items-center gap-3">
                                <span className={`px-2 py-1 rounded text-xs font-medium uppercase ${rule.severity === 'critical' ? 'bg-red-500/10 text-red-400 border border-red-500/20' :
                                        rule.severity === 'warning' ? 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20' :
                                            'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                                    }`}>
                                    {rule.severity}
                                </span>
                                <button
                                    onClick={() => handleDeleteRule(rule.id)}
                                    className="opacity-0 group-hover:opacity-100 p-2 hover:bg-red-500/20 text-slate-500 hover:text-red-400 rounded-lg transition-all"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Active Alerts Panel */}
            <div className="w-full md:w-80 bg-slate-900/80 border border-slate-700 rounded-xl p-6 flex flex-col">
                <h3 className="font-bold text-white mb-4 flex items-center gap-2">
                    <Bell className="w-4 h-4 text-yellow-400" /> Active Alerts
                    {activeAlerts.length > 0 && (
                        <span className="bg-red-500 text-white text-[10px] w-5 h-5 flex items-center justify-center rounded-full">
                            {activeAlerts.length}
                        </span>
                    )}
                </h3>

                <div className="flex-1 overflow-y-auto space-y-2">
                    {activeAlerts.length === 0 ? (
                        <div className="text-center py-10 text-slate-500">
                            <CheckCircle className="w-12 h-12 mx-auto mb-3 opacity-20" />
                            <p className="text-sm">All systems nominal</p>
                            <p className="text-xs opacity-60">No active alerts triggered</p>
                        </div>
                    ) : (
                        activeAlerts.map((alert, i) => (
                            <div key={i} className="bg-red-500/10 border border-red-500/30 rounded-lg p-3 animate-slide-in">
                                <div className="flex items-start gap-2">
                                    <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                                    <div>
                                        <div className="text-sm text-red-200 font-medium">{alert.message}</div>
                                        <div className="text-[10px] text-red-400/70 mt-1">{alert.timestamp}</div>
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>

            {/* Add Rule Modal */}
            {showAddModal && (
                <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in" onClick={() => setShowAddModal(false)}>
                    <div className="bg-slate-900 border border-slate-700 rounded-xl p-6 max-w-sm w-full shadow-2xl" onClick={e => e.stopPropagation()}>
                        <h3 className="text-lg font-bold text-white mb-4">Create New Rule</h3>

                        <div className="space-y-4">
                            <div>
                                <label className="block text-xs text-slate-400 mb-1">Rule Name</label>
                                <input
                                    type="text"
                                    value={newRule.name}
                                    onChange={e => setNewRule({ ...newRule, name: e.target.value })}
                                    className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-sm text-white focus:outline-none focus:border-green-500"
                                    placeholder="e.g. High Latency"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs text-slate-400 mb-1">Metric</label>
                                    <select
                                        value={newRule.metric}
                                        onChange={e => setNewRule({ ...newRule, metric: e.target.value as any })}
                                        className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-sm text-white"
                                    >
                                        <option value="cpu">CPU Usage</option>
                                        <option value="memory">Memory</option>
                                        <option value="bandwidth">Bandwidth</option>
                                        <option value="threats">Threat Count</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs text-slate-400 mb-1">Threshold</label>
                                    <input
                                        type="number"
                                        value={newRule.threshold}
                                        onChange={e => setNewRule({ ...newRule, threshold: Number(e.target.value) })}
                                        className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-sm text-white"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs text-slate-400 mb-1">Severity</label>
                                <div className="grid grid-cols-3 gap-2">
                                    {['info', 'warning', 'critical'].map(lvl => (
                                        <button
                                            key={lvl}
                                            onClick={() => setNewRule({ ...newRule, severity: lvl as any })}
                                            className={`py-2 rounded text-xs font-medium capitalize border ${newRule.severity === lvl
                                                    ? 'bg-slate-700 border-green-500 text-white'
                                                    : 'bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-500'
                                                }`}
                                        >
                                            {lvl}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="pt-2 flex gap-3">
                                <button
                                    onClick={() => setShowAddModal(false)}
                                    className="flex-1 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-sm transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleAddRule}
                                    disabled={!newRule.name}
                                    className="flex-1 py-2 bg-green-600 hover:bg-green-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg text-sm font-semibold transition-colors"
                                >
                                    Create Rule
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AlertRulesEngine;
