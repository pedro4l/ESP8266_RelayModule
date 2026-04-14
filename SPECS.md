# ESP8266 Relay Module - Specifications

**Date**: April 12, 2026  
**Status**: In Development  

---

## 1. System Overview

Advanced WiFi-controlled 4-channel relay module with time-based scheduling.

### Core Features
- **4 independent relays** (GPIO12, GPIO13, GPIO14, GPIO15)
- **WiFi Access Point** (SSID: RelayControl, PSK: 12345678)
- **Time-based scheduling** (DS3231 RTC module)
- **Persistent storage** (SPIFFS JSON configuration)
- **Web interface** (responsive HTML/CSS/JS)
- **Real-time synchronization** from browser

---

## 2. Hardware Requirements

| Component | Spec | Purpose |
|-----------|------|---------|
| ESP8266 | NodeMCUv2 / ESP-12F | Main controller |
| DS3231 | I2C RTC module | Real-time clock + calendar |
| 4x Relay | 5V, GPIO controlled | Load switching |
| FTDI232 | USB serial | Programming |

### GPIO Mapping
| GPIO | Function | Mode |
|------|----------|------|
| GPIO12 (D6) | Relay 1 | Output |
| GPIO13 (D7) | Relay 2 | Output |
| GPIO14 (D5) | Relay 3 | Output |
| GPIO15 (D8) | Relay 4 | Output |
| GPIO4 (D2) | DS3231 SDA | I2C |
| GPIO5 (D1) | DS3231 SCL | I2C |
| GPIO2 (D4) | Status LED | Output |

---

## 3. Data Model

### Configuration File: `/config.json`
```json
{
  "device": {
    "name": "RelayControl",
    "version": "1.0.0",
    "timezone": 0
  },
  "time": {
    "syncedAt": 1744428000,
    "bootTime": 0
  },
  "relays": [
    {
      "id": 0,
      "pin": 12,
      "name": "Relay 1",
      "enabled": true,
      "schedules": [
        {
          "scheduleId": 0,
          "startTime": "08:00",
          "endTime": "15:00",
          "daysOfWeek": [0,1,2,3,4,5,6],
          "enabled": true
        },
        {
          "scheduleId": 1,
          "startTime": "19:30",
          "endTime": "21:00",
          "daysOfWeek": [0,1,2,3,4,5,6],
          "enabled": true
        }
      ]
    },
    {
      "id": 1,
      "pin": 13,
      "name": "Relay 2",
      "enabled": true,
      "schedules": []
    },
    {
      "id": 2,
      "pin": 14,
      "name": "Relay 3",
      "enabled": true,
      "schedules": []
    },
    {
      "id": 3,
      "pin": 15,
      "name": "Relay 4",
      "enabled": true,
      "schedules": []
    }
  ]
}
```

---

## 4. Web API Specification

### Base URL
- **HTTP**: `http://192.168.4.1:80`
- **Format**: JSON for data, HTML for UI

### Endpoints

#### 1. Get Configuration
```
GET /api/config
Response: { relays: [...], device: {...}, time: {...} }
```

#### 2. Update Time (Set RTC)
```
POST /api/time
Body: { timestamp: 1744428000, timezone: 0 }
Response: { success: true, time: {...} }
```

#### 3. Get Current Time
```
GET /api/time
Response: { timestamp: 1744428000, timezone: 0, formatted: "2026-04-12 14:30:45" }
```

#### 4. Get Relay Status
```
GET /api/relay/:id/status
Response: { id: 0, state: 1, name: "Relay 1", uptime: 3600 }
```

#### 5. Set Relay State (Manual Override)
```
POST /api/relay/:id/set
Body: { state: 1, duration: 0 }
Response: { success: true, state: 1 }
```

#### 6. Add Schedule
```
POST /api/relay/:id/schedule
Body: { startTime: "08:00", endTime: "15:00", daysOfWeek: [0-6], enabled: true }
Response: { success: true, scheduleId: 1 }
```

#### 7. Update Schedule
```
PUT /api/relay/:id/schedule/:scheduleId
Body: { startTime: "08:00", endTime: "15:00", daysOfWeek: [0-6], enabled: true }
Response: { success: true }
```

#### 8. Delete Schedule
```
DELETE /api/relay/:id/schedule/:scheduleId
Response: { success: true }
```

#### 9. Get Logs
```
GET /api/logs?limit=50
Response: { logs: [{ timestamp: 1744428000, relay: 0, action: "ON", source: "schedule" }] }
```

#### 10. Full UI
```
GET /
Response: HTML page with embedded CSS/JS
```

---

## 5. Storage Strategy (SPIFFS)

### File System Layout
```
/
├── config.json          (Main config, 2KB)
├── logs.json           (Activity logs, rolling, max 10KB)
└── index.html          (Optional, if using separate file)
```

### SPIFFS Details
- **Total size**: 2-3 MB available
- **Max file size**: Effectively unlimited
- **Persistence**: Survives power cycles
- **Format**: JSON for compatibility

---

## 6. Time Management

### RTC Module (DS3231)
- **I2C Address**: 0x68
- **Provides**: Accurate time with calendar
- **Features**: Temperature compensation, battery backup
- **Syncing**: Via web interface on first boot

### Time Sync Flow
1. Device boots, reads DS3231
2. User opens web interface
3. Browser sends `POST /api/time` with current timestamp
4. ESP8266 sets DS3231
5. Configuration saved with sync time

### Time Format
- **Internal**: Unix timestamp (seconds since 1970)
- **Display**: ISO 8601 (2026-04-12T14:30:45Z)
- **User input**: HH:MM format for schedules

---

## 7. Scheduling Engine

### Operation
1. **Every second**, check current time against all schedules
2. **Match logic**:
   - Current hour+minute matches schedule time window
   - AND schedule is enabled
   - AND current day of week in daysOfWeek list
3. **Action**: Set relay HIGH/LOW accordingly
4. **Hysteresis**: Prevent flapping (only change once per minute)

### Relay States
- `HIGH` (1): Relay energized (load ON)
- `LOW` (0): Relay de-energized (load OFF)
- **Default at boot**: All relays OFF

---

## 8. Web Interface Features

### Dashboard
- **4 relay cards** with real-time state indicators
- **Current time** display (updated from RTC)
- **Quick toggle buttons** per relay
- **Master power indicator**

### Time Settings
- **Date/Time picker** modal
- **Timezone selector**
- **Sync button** (sends to ESP)
- **Last sync timestamp**

### Scheduling Panel (per relay)
- **Add schedule** button
- **Time range picker** (HH:MM format)
- **Day of week checkboxes**
- **Enable/disable toggle** per schedule
- **Delete button**
- **Visual schedule timeline**

### Logs/History
- **Last 50 events** listed
- **Timestamp + relay + action + source** (manual/schedule)
- **Auto-refresh** every 10 seconds
- **Clear logs** button

### Settings
- **Device name** editable
- **WiFi SSID/PSK** view
- **SPIFFS usage** indicator
- **Firmware version**
- **Reboot button**

---

## 9. Testing Requirements

### Unit Tests
- [ ] DS3231 I2C communication
- [ ] JSON parsing (config loading)
- [ ] SPIFFS read/write operations
- [ ] Time synchronization accuracy
- [ ] Schedule matching logic
- [ ] Relay GPIO state changes

### Integration Tests
- [ ] Full boot sequence with config load
- [ ] Web API endpoints (all 10)
- [ ] Manual relay toggle + schedule execution
- [ ] Time persistence after reboot
- [ ] Config persistence after reboot
- [ ] Concurrent API requests handling

### System Tests
- [ ] 24-hour schedule cycle accuracy
- [ ] RTC drift over 1 week
- [ ] SPIFFS corruption recovery
- [ ] WiFi reconnection after drop
- [ ] Memory usage under load

### Acceptance Tests
- [ ] All specs met (Sections 1-8)
- [ ] Web UI responsive (mobile/desktop)
- [ ] No relay flapping
- [ ] All 4 relays controllable independently
- [ ] Schedules survive power cycle
- [ ] Time sync works from browser

---

## 10. Implementation Phases

### Phase 1: Core (Week 1)
- [ ] DS3231 driver integration
- [ ] SPIFFS config management
- [ ] 4-relay GPIO control
- [ ] Web API (POST /api/relay/:id/set)
- [ ] Basic scheduling engine
- [ ] Time synchronization

### Phase 2: Advanced UI (Week 2)
- [ ] Full web interface (HTML/CSS/JS)
- [ ] Schedule CRUD operations
- [ ] Real-time dashboard
- [ ] Logs/history display
- [ ] Settings panel

### Phase 3: Testing & Polish (Week 3)
- [ ] Unit tests
- [ ] Integration tests
- [ ] Bug fixes
- [ ] Performance optimization
- [ ] Documentation completion

---

## 11. Success Criteria

✅ **All 4 relays controllable independently**  
✅ **Schedules execute at configured times**  
✅ **Time persists after power cycle (RTC)**  
✅ **Config persists after power cycle (SPIFFS)**  
✅ **Web interface responsive & intuitive**  
✅ **All API endpoints functional**  
✅ **No memory leaks (heap stable)**  
✅ **WiFi stable & reconnectable**  

---

## 12. Known Constraints

- **ESP8266 RAM**: 80KB (tight, compact code needed)
- **WiFi only**: No ethernet, requires AP mode
- **Single CPU**: No true concurrency, non-blocking code required
- **RTC requires**: External DS3231 module + I2C wiring
- **SPIFFS limitations**: File operations are synchronous, blocking

---

## 13. Revision History

| Version | Date | Changes |
|---------|------|---------|
| 1.0 | 2026-04-12 | Initial specification |

---

**Document Status**: DRAFT - Ready for Implementation
