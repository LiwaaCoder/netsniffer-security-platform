# 🛡️ NetSniffer Security Platform

> A futuristic Network Security Operations Center (SOC) dashboard simulating real-time threat detection, packet analysis, and network defense.

![Dashboard](public/screenshots/dashboard_after_login_1765975596521.png)

## 🚀 Overview

**NetSniffer** is a high-fidelity React application designed to simulate the experience of a modern cybersecurity analyst. It features a fully interactive "Matrix-style" interface with real-time data visualization, threat simulation, and secure authentication flows.

Whether you're demonstrating security concepts or just want a cool-looking dashboard, NetSniffer provides a premium experience.

## ✨ Key Features

### 🔒 Secure Authentication System
A multi-factor login experience featuring:
- **Agent Credentials**: Simulated secure entry.
- **2FA Verification**: Interactive code entry.
- **Biometric Scan**: Visual retina/fingerprint scanning animation.

![Login](public/screenshots/login_screen_initial_1765975542645.png)

### 🛡️ Threat Detection Engine
Real-time monitoring system identifying malicious activity:
- **Live Event Feed**: Rolling log of detecting Port Scans, DDoS, and Malware.
- **Severity Levels**: Auto-classification (Critical, Warning, Info).
- **Interactive Details**: Deep-dive analysis of individual threat events.

![Threats](public/screenshots/threat_dashboard_details_1765974787594.png)

### 🌐 Network Topology Map
Interactive visualization of your network infrastructure:
- **Traffic Animation**: Real-time particles showing data flow.
- **Node Status**: Health indicators for Firewalls, Servers, and Routers.
- **Traffic Types**: Visual distinction between Safe and Malicious traffic.

![Topology](public/screenshots/topology_map_view_1765975043880.png)

### 🔔 Alert Rules Engine
Configurable logic for automated monitoring:
- **Custom Triggers**: Set thresholds for CPU, Bandwidth, or Threat counts.
- **Active Notifications**: Visual alerts when system limits are breached.

![Alerts](public/screenshots/alert_rules_page_1765975349317.png)

---

## 🛠️ Technology Stack

- **Frontend**: React 18, TypeScript
- **Styling**: Tailwind CSS (Custom Animations, Glassmorphism)
- **Icons**: Lucide React
- **Build Tool**: Vite

## 📦 Installation & Setup

1.  **Clone the repository**
    ```bash
    git clone https://github.com/LiwaaCoder/netsniffer-security-platform.git
    cd netsniffer-security-platform
    ```

2.  **Install dependencies**
    ```bash
    npm install
    ```

3.  **Run the development server**
    ```bash
    npm run dev
    ```

4.  **Access the Dashboard**
    Open `http://localhost:3000` in your browser.
    *   **Agent ID**: Any string (e.g., `Agent 007`)
    *   **Password**: Any string
    *   **2FA Code**: Any 6 digits

##  license

MIT License © 2025 LiwaaCoder

## 🏁 Running the full stack locally (frontend + backend + sniffer)

Follow these steps to run the complete pipeline so the app shows real device network events:

1. Start the backend (socket relay + REST API):
```bash
cd /Users/liwaa/netsniffer-security-platform/server
node server.js
```

2. Start the frontend (Vite dev server):
```bash
cd /Users/liwaa/netsniffer-security-platform
npm run dev
```

3. Run the packet sniffer (requires root to capture live traffic):
```bash
cd /Users/liwaa/netsniffer-security-platform
sudo ./sniffer
```
If you cannot run as root, run without sudo (it may capture less or no traffic):
```bash
./sniffer
```

4. Quick test — send a fake threat event to the backend (useful for testing without running the sniffer):
```bash
curl -X POST http://localhost:4000/api/threat -H "Content-Type: application/json" \
 -d '{"src":"192.0.2.1","dst":"198.51.100.2","protocol":"TCP","reason":"test event","hexDump":"deadbeef","timestamp":"2026-01-27T12:00:00Z"}'
```

5. Verify in the UI:
- Open `http://localhost:3000` and watch the Threat Dashboard feed and charts.
- Check the backend terminal for incoming POST logs and the frontend console for WebSocket connect logs.

## 🔁 Pushing changes to GitHub from this repo

If a remote is already configured, push your local branch (replace `main` if your branch differs):
```bash
git add .
git commit -m "chore: update README with run/push instructions and local run steps"
git push origin $(git branch --show-current || main)
```

If you don't have a remote configured yet, add one and push (replace with your repo URL):
```bash
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin $(git branch --show-current || main)
```

If `git push` asks for credentials, use your GitHub username and a personal access token (PAT) with `repo` permissions or set up SSH keys.

---

If you'd like, I can attempt to commit and push these changes from here — tell me the target GitHub repo URL if `git remote -v` shows no remote, otherwise I'll push to the existing remote.
