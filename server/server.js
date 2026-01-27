/**
 * NetSniffer Backend Server
 * Express + Socket.io for real-time threat broadcasting
 * 
 * Endpoints:
 *   POST /api/threat - Receive threat events from C++ sniffer
 *   WebSocket - Broadcast events to React clients
 * 
 * Run: node server.js
 */

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
const server = http.createServer(app);

// Socket.io with CORS for React dev server
const io = new Server(server, {
  cors: {
    origin: ['http://localhost:3000', 'http://localhost:5173'],
    methods: ['GET', 'POST'],
  },
});

app.use(cors());
app.use(express.json());

// ============================================================================
// In-Memory State (replace with Redis/DB for production)
// ============================================================================
let stats = {
  threatCount: 2405,          // Starting count (matches current UI)
  todayCount: 0,
  criticalCount: 0,
  warningCount: 0,
  infoCount: 0,
  recentEvents: [],           // Last 100 events
  activityData: [],           // Time-series for charts (last 60 data points)
};

// Generate activity data point every 5 seconds
setInterval(() => {
  const now = new Date();
  const point = {
    time: now.toLocaleTimeString('en-US', { hour12: false }),
    timestamp: now.toISOString(),
    threats: 0,
  };
  
  // Count threats in last 5 seconds
  const fiveSecsAgo = Date.now() - 5000;
  stats.recentEvents.forEach(evt => {
    if (new Date(evt.timestamp).getTime() > fiveSecsAgo) {
      point.threats++;
    }
  });
  
  stats.activityData.push(point);
  if (stats.activityData.length > 60) {
    stats.activityData.shift();
  }
  
  io.emit('activity-update', point);
}, 5000);

// ============================================================================
// REST API
// ============================================================================

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', uptime: process.uptime() });
});

// Get current stats
app.get('/api/stats', (req, res) => {
  res.json({
    threatCount: stats.threatCount,
    todayCount: stats.todayCount,
    criticalCount: stats.criticalCount,
    warningCount: stats.warningCount,
    infoCount: stats.infoCount,
  });
});

// Get recent events
app.get('/api/events', (req, res) => {
  const limit = parseInt(req.query.limit) || 50;
  res.json(stats.recentEvents.slice(0, limit));
});

// Get activity chart data
app.get('/api/activity', (req, res) => {
  res.json(stats.activityData);
});

// Receive threat from C++ sniffer
app.post('/api/threat', (req, res) => {
  const event = {
    id: req.body.id || `evt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    type: req.body.type || 'Unknown',
    severity: req.body.severity || 'Info',
    srcIp: req.body.srcIp || '0.0.0.0',
    dstIp: req.body.dstIp || '0.0.0.0',
    srcPort: req.body.srcPort || 0,
    dstPort: req.body.dstPort || 0,
    protocol: req.body.protocol || 'TCP',
    description: req.body.description || '',
    timestamp: req.body.timestamp || new Date().toISOString(),
    hexDump: req.body.hexDump || '',
  };
  
  // Update stats
  stats.threatCount++;
  stats.todayCount++;
  
  switch (event.severity) {
    case 'Critical':
      stats.criticalCount++;
      break;
    case 'Warning':
      stats.warningCount++;
      break;
    default:
      stats.infoCount++;
  }
  
  // Add to recent events (keep last 100)
  stats.recentEvents.unshift(event);
  if (stats.recentEvents.length > 100) {
    stats.recentEvents.pop();
  }
  
  // Broadcast to all connected clients
  io.emit('threat-event', event);
  io.emit('stats-update', {
    threatCount: stats.threatCount,
    todayCount: stats.todayCount,
    criticalCount: stats.criticalCount,
    warningCount: stats.warningCount,
    infoCount: stats.infoCount,
  });
  
  res.json({ success: true, id: event.id });
});

// ============================================================================
// WebSocket Connections
// ============================================================================
io.on('connection', (socket) => {
  console.log(`Client connected: ${socket.id}`);
  
  // Send current state on connect
  socket.emit('init', {
    stats: {
      threatCount: stats.threatCount,
      todayCount: stats.todayCount,
      criticalCount: stats.criticalCount,
      warningCount: stats.warningCount,
      infoCount: stats.infoCount,
    },
    recentEvents: stats.recentEvents.slice(0, 50),
    activityData: stats.activityData,
  });
  
  socket.on('disconnect', () => {
    console.log(`Client disconnected: ${socket.id}`);
  });
});

// ============================================================================
// Start Server
// ============================================================================
const PORT = process.env.PORT || 4000;
server.listen(PORT, () => {
  console.log(`🛡️  NetSniffer Backend running on http://localhost:${PORT}`);
  console.log(`   POST /api/threat - Receive threat events`);
  console.log(`   WebSocket - Real-time broadcasting`);
});
