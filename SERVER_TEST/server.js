/**
 * Express Server - REST API & Web UI
 * Implements all 10 API endpoints from SPECS.md
 */

const express = require('express');
const path = require('path');
const RTCManager = require('./rtc');
const StorageManager = require('./storage');
const SchedulerEngine = require('./scheduler');

const app = express();
const PORT = 3000;

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Initialize managers
const rtc = new RTCManager();
const storage = new StorageManager();
const scheduler = new SchedulerEngine(rtc, storage);

// Run scheduler every 5 seconds
setInterval(() => {
  scheduler.updateRelayStates();
}, 5000);

console.log('[Server] Initialized with managers');

// ========== API ENDPOINTS ==========

/**
 * 1. GET /api/config
 * Get full configuration
 */
app.get('/api/config', (req, res) => {
  const config = storage.getConfig();
  res.json({
    success: true,
    data: config
  });
});

/**
 * 2. POST /api/time
 * Set time (sync from browser)
 */
app.post('/api/time', (req, res) => {
  const { timestamp, timezone } = req.body;
  
  if (!timestamp) {
    return res.status(400).json({
      success: false,
      error: 'Missing timestamp field'
    });
  }

  const result = rtc.setTime(timestamp);
  storage.config.time.syncedAt = result.syncedAt;
  storage.config.device.timezone = timezone || 0;
  storage.saveConfig();

  res.json({
    success: true,
    data: result
  });
});

/**
 * 3. GET /api/time
 * Get current time
 */
app.get('/api/time', (req, res) => {
  const timeData = rtc.getTime();
  res.json({
    success: true,
    data: timeData
  });
});

/**
 * 4. GET /api/relay/:id/status
 * Get relay status
 */
app.get('/api/relay/:id/status', (req, res) => {
  const relayId = parseInt(req.params.id);
  
  if (relayId < 0 || relayId > 3) {
    return res.status(400).json({
      success: false,
      error: 'Invalid relay ID'
    });
  }

  const relay = storage.getRelay(relayId);
  const state = scheduler.relayStates[relayId];

  res.json({
    success: true,
    data: {
      id: relayId,
      name: relay.name,
      pin: relay.pin,
      state,
      enabled: relay.enabled,
      scheduleCount: relay.schedules.length
    }
  });
});

/**
 * 5. POST /api/relay/:id/set
 * Set relay state manually
 */
app.post('/api/relay/:id/set', (req, res) => {
  const relayId = parseInt(req.params.id);
  const { state } = req.body;

  if (relayId < 0 || relayId > 3) {
    return res.status(400).json({
      success: false,
      error: 'Invalid relay ID'
    });
  }

  if (state === undefined) {
    return res.status(400).json({
      success: false,
      error: 'Missing state field'
    });
  }

  const result = scheduler.setManualOverride(relayId, state);

  res.json({
    success: true,
    data: result
  });
});

/**
 * 6. POST /api/relay/:id/schedule
 * Add schedule to relay
 */
app.post('/api/relay/:id/schedule', (req, res) => {
  const relayId = parseInt(req.params.id);
  const { startTime, endTime, daysOfWeek, enabled } = req.body;

  if (relayId < 0 || relayId > 3) {
    return res.status(400).json({
      success: false,
      error: 'Invalid relay ID'
    });
  }

  if (!startTime || !endTime) {
    return res.status(400).json({
      success: false,
      error: 'Missing startTime or endTime'
    });
  }

  try {
    const schedule = storage.addSchedule(relayId, {
      startTime,
      endTime,
      daysOfWeek: daysOfWeek || [0,1,2,3,4,5,6],
      enabled: enabled !== false
    });

    res.json({
      success: true,
      data: schedule
    });
  } catch (err) {
    res.status(400).json({
      success: false,
      error: err.message
    });
  }
});

/**
 * 7. PUT /api/relay/:id/schedule/:scheduleId
 * Update schedule
 */
app.put('/api/relay/:id/schedule/:scheduleId', (req, res) => {
  const relayId = parseInt(req.params.id);
  const scheduleId = parseInt(req.params.scheduleId);
  const updates = req.body;

  if (relayId < 0 || relayId > 3) {
    return res.status(400).json({
      success: false,
      error: 'Invalid relay ID'
    });
  }

  try {
    const schedule = storage.updateSchedule(relayId, scheduleId, updates);
    res.json({
      success: true,
      data: schedule
    });
  } catch (err) {
    res.status(400).json({
      success: false,
      error: err.message
    });
  }
});

/**
 * 8. DELETE /api/relay/:id/schedule/:scheduleId
 * Delete schedule
 */
app.delete('/api/relay/:id/schedule/:scheduleId', (req, res) => {
  const relayId = parseInt(req.params.id);
  const scheduleId = parseInt(req.params.scheduleId);

  if (relayId < 0 || relayId > 3) {
    return res.status(400).json({
      success: false,
      error: 'Invalid relay ID'
    });
  }

  try {
    storage.deleteSchedule(relayId, scheduleId);
    res.json({
      success: true,
      message: `Schedule ${scheduleId} deleted from relay ${relayId}`
    });
  } catch (err) {
    res.status(400).json({
      success: false,
      error: err.message
    });
  }
});

/**
 * 9. GET /api/logs
 * Get activity logs
 */
app.get('/api/logs', (req, res) => {
  const limit = parseInt(req.query.limit) || 50;
  const logs = storage.getLogs(limit);

  res.json({
    success: true,
    data: {
      count: logs.length,
      logs
    }
  });
});

/**
 * 10. GET /
 * Serve web UI
 */
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Debug endpoint
app.get('/api/debug/schedule-matching', (req, res) => {
  const results = scheduler.testScheduleMatching();
  res.json({
    success: true,
    data: results
  });
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', uptime: process.uptime() });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found'
  });
});

// Export app for testing
module.exports = app;

// Start server only when run directly (not imported)
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`\n========================================`);
    console.log(`[Server] Relay Module Test Server`);
    console.log(`[Server] Listening on http://localhost:${PORT}`);
    console.log(`========================================\n`);
    console.log(`Open your browser and go to: http://localhost:${PORT}`);
    console.log(`API Docs: http://localhost:${PORT}/api/config\n`);
  });
}
