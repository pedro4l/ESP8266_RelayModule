/**
 * Storage Manager - File-based config (simulates SPIFFS on ESP8266)
 */

const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, 'data');
const CONFIG_FILE = path.join(DATA_DIR, 'config.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

/**
 * Default configuration template
 */
const DEFAULT_CONFIG = {
  device: {
    name: "RelayControl",
    version: "1.0.0",
    timezone: 0
  },
  time: {
    syncedAt: Math.floor(Date.now() / 1000),
    bootTime: Math.floor(Date.now() / 1000)
  },
  relays: [
    {
      id: 0,
      pin: 12,
      name: "Relay 1",
      enabled: true,
      manualState: 0,
      schedules: []
    },
    {
      id: 1,
      pin: 13,
      name: "Relay 2",
      enabled: true,
      manualState: 0,
      schedules: []
    },
    {
      id: 2,
      pin: 14,
      name: "Relay 3",
      enabled: true,
      manualState: 0,
      schedules: []
    },
    {
      id: 3,
      pin: 15,
      name: "Relay 4",
      enabled: true,
      manualState: 0,
      schedules: []
    }
  ],
  logs: []
};

class StorageManager {
  constructor() {
    this.config = this.loadConfig();
  }

  /**
   * Load configuration from file
   */
  loadConfig() {
    try {
      if (fs.existsSync(CONFIG_FILE)) {
        const data = fs.readFileSync(CONFIG_FILE, 'utf8');
        return JSON.parse(data);
      }
    } catch (err) {
      console.error('[Storage] Error loading config:', err.message);
    }
    
    // Return default if file doesn't exist or error
    return JSON.parse(JSON.stringify(DEFAULT_CONFIG));
  }

  /**
   * Save configuration to file
   */
  saveConfig() {
    try {
      fs.writeFileSync(CONFIG_FILE, JSON.stringify(this.config, null, 2), 'utf8');
      console.log('[Storage] Config saved');
      return { success: true };
    } catch (err) {
      console.error('[Storage] Error saving config:', err.message);
      return { success: false, error: err.message };
    }
  }

  /**
   * Get full configuration
   */
  getConfig() {
    return this.config;
  }

  /**
   * Get relay by ID
   */
  getRelay(relayId) {
    return this.config.relays.find(r => r.id === relayId);
  }

  /**
   * Set relay manual state
   */
  setRelayState(relayId, state) {
    const relay = this.getRelay(relayId);
    if (!relay) throw new Error(`Relay ${relayId} not found`);
    
    relay.manualState = state ? 1 : 0;
    this.saveConfig();
    return relay;
  }

  /**
   * Add schedule to relay
   */
  addSchedule(relayId, schedule) {
    const relay = this.getRelay(relayId);
    if (!relay) throw new Error(`Relay ${relayId} not found`);
    
    const scheduleId = relay.schedules.length > 0 
      ? Math.max(...relay.schedules.map(s => s.scheduleId)) + 1 
      : 0;
    
    const newSchedule = {
      scheduleId,
      startTime: schedule.startTime,
      endTime: schedule.endTime,
      daysOfWeek: schedule.daysOfWeek || [0,1,2,3,4,5,6],
      enabled: schedule.enabled !== false
    };
    
    relay.schedules.push(newSchedule);
    this.saveConfig();
    return newSchedule;
  }

  /**
   * Update schedule
   */
  updateSchedule(relayId, scheduleId, updates) {
    const relay = this.getRelay(relayId);
    if (!relay) throw new Error(`Relay ${relayId} not found`);
    
    const schedule = relay.schedules.find(s => s.scheduleId === scheduleId);
    if (!schedule) throw new Error(`Schedule ${scheduleId} not found`);
    
    Object.assign(schedule, updates);
    this.saveConfig();
    return schedule;
  }

  /**
   * Delete schedule
   */
  deleteSchedule(relayId, scheduleId) {
    const relay = this.getRelay(relayId);
    if (!relay) throw new Error(`Relay ${relayId} not found`);
    
    relay.schedules = relay.schedules.filter(s => s.scheduleId !== scheduleId);
    this.saveConfig();
    return { success: true };
  }

  /**
   * Add log entry
   */
  addLog(relayId, action, source = 'manual') {
    const logEntry = {
      timestamp: Math.floor(Date.now() / 1000),
      relay: relayId,
      action,
      source
    };
    
    this.config.logs.push(logEntry);
    
    // Keep only last 100 logs
    if (this.config.logs.length > 100) {
      this.config.logs = this.config.logs.slice(-100);
    }
    
    this.saveConfig();
    return logEntry;
  }

  /**
   * Get logs
   */
  getLogs(limit = 50) {
    return this.config.logs.slice(-limit);
  }

  /**
   * Clear all logs
   */
  clearLogs() {
    this.config.logs = [];
    this.saveConfig();
    return { success: true };
  }

  /**
   * Reset to default config
   */
  reset() {
    this.config = JSON.parse(JSON.stringify(DEFAULT_CONFIG));
    this.saveConfig();
    return { success: true };
  }
}

module.exports = StorageManager;
