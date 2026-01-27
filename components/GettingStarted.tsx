import React from 'react';
import { HelpCircle } from 'lucide-react';

const GettingStarted: React.FC = () => {
  return (
    <div className="max-w-2xl mx-auto text-sm text-slate-300">
      <div className="flex items-center gap-3 mb-4">
        <div className="p-2 rounded-md bg-slate-800 text-cyan-300">
          <HelpCircle className="w-5 h-5" />
        </div>
        <h3 className="text-lg font-semibold text-white">Getting Started — NetSniffer (Beginner)</h3>
      </div>

      <section className="mb-4">
        <h4 className="font-medium text-white mb-2">Quick Overview</h4>
        <p className="text-slate-400">NetSniffer is a visual simulator of a SOC dashboard. Use the left sidebar to navigate between major features: <strong>Dashboard</strong>, <strong>Packet Capture</strong>, <strong>Threat Detection</strong>, <strong>Topology Map</strong>, <strong>Alert Rules</strong>, and <strong>Source Code</strong>.</p>
      </section>

      <section className="mb-4">
        <h4 className="font-medium text-white mb-2">Keyboard Shortcuts</h4>
        <ul className="list-disc ml-5 text-slate-400">
          <li><strong>⌘ / Ctrl + 1</strong> — Dashboard</li>
          <li><strong>⌘ / Ctrl + 2</strong> — Packet Capture</li>
          <li><strong>⌘ / Ctrl + 3</strong> — Threat Detection</li>
          <li><strong>⌘ / Ctrl + 4</strong> — Topology Map</li>
          <li><strong>⌘ / Ctrl + 5</strong> — Alert Rules</li>
          <li><strong>⌘ / Ctrl + 6</strong> — Source Code</li>
          <li><strong>⌘ / Ctrl + K</strong> — Toggle shortcuts help</li>
        </ul>
      </section>

      <section className="mb-4">
        <h4 className="font-medium text-white mb-2">Feature Guide</h4>
        <div className="space-y-2 text-slate-400">
          <p><strong>Dashboard</strong>: Overview of system stats, threat counts and quick actions. Click feature cards to jump into specific tools.</p>
          <p><strong>Packet Capture</strong>: Simulated terminal where packets are shown. Use this to see how traffic flows and to learn basic packet fields (src/dst IP, ports, protocol).</p>
          <p><strong>Threat Detection</strong>: Live event feed showing simulated detections. Open an event to see details and severity levels.</p>
          <p><strong>Topology Map</strong>: Visual view of nodes and traffic. Great for understanding how devices relate on a network.</p>
          <p><strong>Alert Rules</strong>: Shows how thresholds and triggers create alerts. Try adjusting rules to see how alerts fire.</p>
        </div>
      </section>

      <section className="mb-4">
        <h4 className="font-medium text-white mb-2">Tips for Beginners</h4>
        <ol className="list-decimal ml-5 text-slate-400">
          <li>Start at the Dashboard to get familiar with the UI and current system stats.</li>
          <li>Open Packet Capture to inspect packet details and learn common fields.</li>
          <li>Switch to Threat Detection to observe how the system classifies and logs events.</li>
          <li>Use the Topology Map to visualize where traffic originates and where it flows.</li>
          <li>Export a report from the Dashboard (top-right) to save a snapshot of the current state.</li>
        </ol>
      </section>

      <section className="mb-4">
        <h4 className="font-medium text-white mb-2">Where to Learn More</h4>
        <p className="text-slate-400">This app is a simulator — for real-world learning, explore resources on TCP/IP basics, packet capture with Wireshark, and fundamental SOC concepts like triage, indicators of compromise (IOCs), and incident response.</p>
      </section>

      <div className="text-right mt-4">
        <span className="text-[11px] text-slate-500">Tip: press <strong>⌘/Ctrl + K</strong> to view shortcuts quickly.</span>
      </div>
    </div>
  );
};

export default GettingStarted;
